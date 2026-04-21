import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { FeedbackService } from '../src/feedback/feedback.service';
import { HealthController } from '../src/health/health.controller';

describe('feedback-api health (e2e)', () => {
  let app: INestApplication;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [
        {
          provide: FeedbackService,
          useValue: {
            getDispatchQueueStatus: () =>
              Promise.resolve({
                pendingJobs: 0,
                failedJobs: 0,
              }),
          },
        },
      ],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  it('/healthz (GET)', () => {
    const server = app.getHttpServer() as Parameters<typeof request>[0];
    return request(server)
      .get('/healthz')
      .expect(200)
      .expect({ status: 'ok', service: 'feedback-api' });
  });

  afterEach(async () => {
    await app.close();
  });
});
