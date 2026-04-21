import { Controller, Get } from '@nestjs/common';

@Controller()
export class HealthController {
  @Get('healthz')
  healthz() {
    return { status: 'ok', service: 'feedback-mcp' };
  }

  @Get('readyz')
  readyz() {
    return { status: 'ready', service: 'feedback-mcp' };
  }
}
