import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  Req,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import type { Request } from 'express';
import { FeedbackService } from './feedback.service';
import { CreateFeedbackDto } from './dto/create-feedback.dto';
import { ListFeedbackDto } from './dto/list-feedback.dto';
import { ReviewFeedbackDto } from './dto/review-feedback.dto';
import { AnonymousIdentityProvider } from './identity/anonymous-identity.provider';

@Controller('feedback')
@UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
export class FeedbackController {
  constructor(
    private readonly feedbackService: FeedbackService,
    private readonly identityProvider: AnonymousIdentityProvider,
  ) {}

  @Get()
  async list(@Query() query: ListFeedbackDto) {
    return this.feedbackService.list(query);
  }

  @Post()
  async create(@Body() body: CreateFeedbackDto, @Req() request: Request) {
    const userId = this.identityProvider.resolveUserId(request.headers);
    return this.feedbackService.create(body, userId);
  }

  @Post(':id/approve')
  async approve(
    @Param('id') id: string,
    @Body() body: ReviewFeedbackDto,
    @Req() request: Request,
  ) {
    const userId = this.identityProvider.resolveUserId(request.headers);
    return this.feedbackService.approve(id, body, userId);
  }

  @Post(':id/reject')
  async reject(
    @Param('id') id: string,
    @Body() body: ReviewFeedbackDto,
    @Req() request: Request,
  ) {
    const userId = this.identityProvider.resolveUserId(request.headers);
    return this.feedbackService.reject(id, body, userId);
  }
}
