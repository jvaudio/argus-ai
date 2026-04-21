/* eslint-disable @typescript-eslint/no-unsafe-return, @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/require-await, @typescript-eslint/no-unsafe-call */
import { BadRequestException } from '@nestjs/common';
import { FEEDBACK_STATUSES } from '../common/types';
import { FeedbackService } from './feedback.service';

describe('FeedbackService', () => {
  const createRepositoryMock = () => ({
    create: jest.fn((value) => value),
    save: jest.fn(async (value) => ({ ...value, id: value.id ?? 'item-1' })),
    find: jest.fn(async () => []),
    findOne: jest.fn(),
    count: jest.fn(async () => 0),
  });

  const makeService = (requiresSecondApprover: boolean) => {
    const itemsRepository = createRepositoryMock();
    const eventsRepository = createRepositoryMock();
    const jobsRepository = createRepositoryMock();

    const dispatchService = {
      enqueue: jest.fn(async () => undefined),
    };

    const feedbackGateway = {
      broadcastItemEvent: jest.fn(),
    };

    const configService = {
      get: jest.fn((key: string) => {
        if (key === 'REQUIRES_SECOND_APPROVER') {
          return String(requiresSecondApprover);
        }

        return undefined;
      }),
    };

    const service = new FeedbackService(
      itemsRepository as never,
      eventsRepository as never,
      jobsRepository as never,
      dispatchService as never,
      feedbackGateway as never,
      configService as never,
    );

    return {
      service,
      itemsRepository,
      dispatchService,
    };
  };

  it('enqueues dispatch immediately when second approver is disabled', async () => {
    const { service, dispatchService } = makeService(false);

    await service.create(
      {
        appKey: 'app-a',
        pageUrl: 'https://example.test',
        markerXPercent: 30,
        markerY: 120,
        comment: 'Button contrast needs improvement',
        element: { domPath: 'button.primary' },
      },
      'alice',
    );

    expect(dispatchService.enqueue).toHaveBeenCalledTimes(1);
  });

  it('does not enqueue dispatch until approval when second approver is enabled', async () => {
    const { service, dispatchService } = makeService(true);

    await service.create(
      {
        appKey: 'app-a',
        pageUrl: 'https://example.test',
        markerXPercent: 30,
        markerY: 120,
        comment: 'Header spacing is inconsistent',
        element: { domPath: 'h1.page-title' },
      },
      'alice',
    );

    expect(dispatchService.enqueue).not.toHaveBeenCalled();
  });

  it('rejects approval by the same creator', async () => {
    const { service, itemsRepository } = makeService(true);

    itemsRepository.findOne.mockResolvedValue({
      id: 'item-1',
      appKey: 'app-a',
      pageUrl: 'https://example.test',
      createdBy: 'alice',
      status: FEEDBACK_STATUSES.submitted,
      version: 1,
    });

    await expect(
      service.approve('item-1', { approverId: 'alice' }, 'alice'),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
