import { Controller, Get } from '@nestjs/common';
import { FeedbackService } from '../feedback/feedback.service';

@Controller()
export class HealthController {
  constructor(private readonly feedbackService: FeedbackService) {}

  @Get('healthz')
  healthz() {
    return { status: 'ok', service: 'feedback-api' };
  }

  @Get('readyz')
  async readyz() {
    const queue = await this.feedbackService.getDispatchQueueStatus();
    return { status: 'ready', queue };
  }
}
