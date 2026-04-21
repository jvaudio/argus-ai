import {
  Body,
  Controller,
  Headers,
  Post,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { DispatchDto } from './dto';
import { DispatchService } from './dispatch.service';

@Controller()
@UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
export class DispatchController {
  constructor(private readonly dispatchService: DispatchService) {}

  @Post('dispatch')
  async dispatch(
    @Body() body: DispatchDto,
    @Headers('authorization') authorization: string | undefined,
    @Headers('x-idempotency-key') idempotencyKey: string | undefined,
  ) {
    this.dispatchService.validateToken(authorization);

    const result = await this.dispatchService.forwardToAgent(
      body,
      idempotencyKey,
    );
    return {
      ...result,
      receivedAt: new Date().toISOString(),
    };
  }
}
