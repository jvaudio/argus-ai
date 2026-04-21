import { Module } from '@nestjs/common';
import { HealthController } from './health.controller';
import { FeedbackModule } from '../feedback/feedback.module';

@Module({
  imports: [FeedbackModule],
  controllers: [HealthController],
})
export class HealthModule {}
