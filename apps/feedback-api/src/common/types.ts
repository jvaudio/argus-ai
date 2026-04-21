export const FEEDBACK_STATUSES = {
  submitted: 'submitted',
  approved: 'approved',
  rejected: 'rejected',
  dispatched: 'dispatched',
  dispatchFailed: 'dispatch_failed',
} as const;

export type FeedbackStatus =
  (typeof FEEDBACK_STATUSES)[keyof typeof FEEDBACK_STATUSES];

export interface RoomKey {
  appKey: string;
  pageUrl: string;
}

export function toRoomKey(input: RoomKey): string {
  return `${input.appKey}::${input.pageUrl}`;
}

export function isResolvedStatus(status: FeedbackStatus): boolean {
  return (
    status === FEEDBACK_STATUSES.rejected ||
    status === FEEDBACK_STATUSES.dispatched
  );
}
