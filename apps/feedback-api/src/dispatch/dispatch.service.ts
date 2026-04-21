import { HttpException, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { FEEDBACK_STATUSES } from '../common/types';
import { DispatchJobEntity } from '../feedback/entities/dispatch-job.entity';
import { FeedbackEventEntity } from '../feedback/entities/feedback-event.entity';
import { FeedbackItemEntity } from '../feedback/entities/feedback-item.entity';

@Injectable()
export class DispatchService {
  private readonly logger = new Logger(DispatchService.name);

  constructor(
    @InjectRepository(DispatchJobEntity)
    private readonly jobsRepository: Repository<DispatchJobEntity>,
    @InjectRepository(FeedbackItemEntity)
    private readonly itemsRepository: Repository<FeedbackItemEntity>,
    @InjectRepository(FeedbackEventEntity)
    private readonly eventsRepository: Repository<FeedbackEventEntity>,
    private readonly configService: ConfigService,
  ) {}

  async enqueue(item: FeedbackItemEntity): Promise<void> {
    const idempotencyKey = `${item.id}:${item.version}`;

    const existing = await this.jobsRepository.findOne({
      where: { idempotencyKey },
    });
    if (existing) {
      return;
    }

    const job = this.jobsRepository.create({
      item,
      idempotencyKey,
      status: 'pending',
    });

    await this.jobsRepository.save(job);
  }

  @Cron(CronExpression.EVERY_5_SECONDS)
  async processPendingJobs(): Promise<void> {
    const pendingJobs = await this.jobsRepository.find({
      where: {
        status: 'pending',
      },
      relations: ['item'],
      take: 25,
      order: { createdAt: 'ASC' },
    });

    for (const job of pendingJobs) {
      if (job.nextAttemptAt.getTime() > Date.now()) {
        continue;
      }

      await this.dispatchJob(job);
    }
  }

  private async dispatchJob(job: DispatchJobEntity): Promise<void> {
    const endpoint = this.configService.get<string>('MCP_DISPATCH_URL');
    if (!endpoint) {
      throw new HttpException('MCP_DISPATCH_URL is required', 500);
    }

    const apiToken = this.configService.get<string>('MCP_DISPATCH_TOKEN');
    const { item } = job;

    try {
      const response = await fetch(`${endpoint.replace(/\/$/, '')}/dispatch`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          ...(apiToken ? { authorization: `Bearer ${apiToken}` } : {}),
          'x-idempotency-key': job.idempotencyKey,
        },
        body: JSON.stringify({
          feedbackId: item.id,
          version: item.version,
          appKey: item.appKey,
          pageUrl: item.pageUrl,
          comment: item.comment,
          element: item.elementPayload,
          createdBy: item.createdBy,
          approvedBy: item.approvedBy,
        }),
      });

      if (!response.ok) {
        throw new Error(`Dispatch endpoint returned ${response.status}`);
      }

      job.status = 'succeeded';
      job.attempts += 1;
      job.lastError = undefined;
      await this.jobsRepository.save(job);

      item.status = FEEDBACK_STATUSES.dispatched;
      item.dispatchedAt = new Date();
      await this.itemsRepository.save(item);

      await this.eventsRepository.save(
        this.eventsRepository.create({
          item,
          eventType: 'dispatched',
        }),
      );
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unknown dispatch error';
      this.logger.warn(`Dispatch failed for job ${job.id}: ${message}`);

      job.status = 'pending';
      job.attempts += 1;
      job.lastError = message;
      job.nextAttemptAt = new Date(
        Date.now() + Math.min(job.attempts * 5000, 30000),
      );

      if (job.attempts >= 8) {
        job.status = 'failed';
        item.status = FEEDBACK_STATUSES.dispatchFailed;
        await this.itemsRepository.save(item);
      }

      await this.jobsRepository.save(job);

      await this.eventsRepository.save(
        this.eventsRepository.create({
          item,
          eventType: 'dispatch_failed',
          metadata: { reason: message, attempts: job.attempts },
        }),
      );
    }
  }
}
