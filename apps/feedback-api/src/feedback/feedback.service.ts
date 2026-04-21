import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { FEEDBACK_STATUSES, isResolvedStatus } from '../common/types';
import { DispatchService } from '../dispatch/dispatch.service';
import { FeedbackGateway } from '../realtime/feedback.gateway';
import { CreateFeedbackDto } from './dto/create-feedback.dto';
import { ListFeedbackDto } from './dto/list-feedback.dto';
import { ReviewFeedbackDto } from './dto/review-feedback.dto';
import { DispatchJobEntity } from './entities/dispatch-job.entity';
import { FeedbackEventEntity } from './entities/feedback-event.entity';
import { FeedbackItemEntity } from './entities/feedback-item.entity';

@Injectable()
export class FeedbackService {
  constructor(
    @InjectRepository(FeedbackItemEntity)
    private readonly itemsRepository: Repository<FeedbackItemEntity>,
    @InjectRepository(FeedbackEventEntity)
    private readonly eventsRepository: Repository<FeedbackEventEntity>,
    @InjectRepository(DispatchJobEntity)
    private readonly jobsRepository: Repository<DispatchJobEntity>,
    private readonly dispatchService: DispatchService,
    private readonly feedbackGateway: FeedbackGateway,
    private readonly configService: ConfigService,
  ) {}

  async list(query: ListFeedbackDto): Promise<FeedbackItemEntity[]> {
    const items = await this.itemsRepository.find({
      where: {
        appKey: query.appKey,
        pageUrl: query.pageUrl,
      },
      order: { createdAt: 'DESC' },
    });

    if (query.includeResolved) {
      return items;
    }

    return items.filter((item) => !isResolvedStatus(item.status));
  }

  async create(
    dto: CreateFeedbackDto,
    userId: string,
  ): Promise<FeedbackItemEntity> {
    const item = this.itemsRepository.create({
      appKey: dto.appKey,
      pageUrl: dto.pageUrl,
      markerXPercent: dto.markerXPercent,
      markerY: dto.markerY,
      comment: dto.comment,
      elementPayload: dto.element,
      createdBy: userId,
      status: FEEDBACK_STATUSES.submitted,
      version: 1,
    });

    const saved = await this.itemsRepository.save(item);

    await this.eventsRepository.save(
      this.eventsRepository.create({
        item: saved,
        eventType: 'created',
        actorId: userId,
      }),
    );

    const requiresSecondApprover =
      this.configService.get<string>('REQUIRES_SECOND_APPROVER') === 'true';
    if (!requiresSecondApprover) {
      await this.dispatchService.enqueue(saved);
    }

    this.feedbackGateway.broadcastItemEvent(
      { appKey: saved.appKey, pageUrl: saved.pageUrl },
      'created',
      saved,
    );

    return saved;
  }

  async approve(
    itemId: string,
    reviewerInput: ReviewFeedbackDto,
    fallbackUserId: string,
  ): Promise<FeedbackItemEntity> {
    const item = await this.itemsRepository.findOne({ where: { id: itemId } });
    if (!item) {
      throw new NotFoundException('Feedback item not found');
    }

    const reviewerId = reviewerInput.approverId ?? fallbackUserId;
    if (reviewerId === item.createdBy) {
      throw new BadRequestException(
        'Reviewer must be different from creator when approving feedback',
      );
    }

    item.approvedBy = reviewerId;
    item.approvedAt = new Date();
    item.status = FEEDBACK_STATUSES.approved;
    item.version += 1;

    const saved = await this.itemsRepository.save(item);

    await this.eventsRepository.save(
      this.eventsRepository.create({
        item: saved,
        eventType: 'approved',
        actorId: reviewerId,
      }),
    );

    await this.dispatchService.enqueue(saved);

    this.feedbackGateway.broadcastItemEvent(
      { appKey: saved.appKey, pageUrl: saved.pageUrl },
      'updated',
      saved,
    );

    return saved;
  }

  async reject(
    itemId: string,
    reviewerInput: ReviewFeedbackDto,
    fallbackUserId: string,
  ): Promise<FeedbackItemEntity> {
    const item = await this.itemsRepository.findOne({ where: { id: itemId } });
    if (!item) {
      throw new NotFoundException('Feedback item not found');
    }

    const reviewerId = reviewerInput.approverId ?? fallbackUserId;

    item.approvedBy = reviewerId;
    item.approvedAt = new Date();
    item.status = FEEDBACK_STATUSES.rejected;
    item.version += 1;

    const saved = await this.itemsRepository.save(item);

    await this.eventsRepository.save(
      this.eventsRepository.create({
        item: saved,
        eventType: 'rejected',
        actorId: reviewerId,
        metadata: reviewerInput.reason
          ? { reason: reviewerInput.reason }
          : undefined,
      }),
    );

    this.feedbackGateway.broadcastItemEvent(
      { appKey: saved.appKey, pageUrl: saved.pageUrl },
      'updated',
      saved,
    );

    return saved;
  }

  async getDispatchQueueStatus(): Promise<{
    pendingJobs: number;
    failedJobs: number;
  }> {
    const [pendingJobs, failedJobs] = await Promise.all([
      this.jobsRepository.count({ where: { status: 'pending' } }),
      this.jobsRepository.count({ where: { status: 'failed' } }),
    ]);

    return { pendingJobs, failedJobs };
  }
}
