import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DispatchService } from '../dispatch/dispatch.service';
import { FeedbackGateway } from '../realtime/feedback.gateway';
import { FeedbackController } from './feedback.controller';
import { FeedbackService } from './feedback.service';
import { DispatchJobEntity } from './entities/dispatch-job.entity';
import { FeedbackEventEntity } from './entities/feedback-event.entity';
import { FeedbackItemEntity } from './entities/feedback-item.entity';
import { AnonymousIdentityProvider } from './identity/anonymous-identity.provider';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      FeedbackItemEntity,
      FeedbackEventEntity,
      DispatchJobEntity,
    ]),
  ],
  controllers: [FeedbackController],
  providers: [
    FeedbackService,
    DispatchService,
    FeedbackGateway,
    AnonymousIdentityProvider,
  ],
  exports: [FeedbackService],
})
export class FeedbackModule {}
