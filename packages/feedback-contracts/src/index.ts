export const FEEDBACK_STATUSES = [
  "submitted",
  "approved",
  "rejected",
  "dispatched",
  "dispatch_failed"
] as const;

export type FeedbackStatus = (typeof FEEDBACK_STATUSES)[number];

export interface ElementContext {
  tagName: string;
  domPath: string;
  ariaLabel?: string;
  role?: string;
  textSnippet?: string;
  classList: string[];
  boundingRect: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  computedStyles: Record<string, string>;
  isFixedOrSticky: boolean;
}

export interface FeedbackItem {
  id: string;
  appKey: string;
  pageUrl: string;
  markerXPercent: number;
  markerY: number;
  comment: string;
  status: FeedbackStatus;
  version: number;
  createdBy: string;
  approvedBy?: string;
  createdAt: string;
  approvedAt?: string;
  dispatchedAt?: string;
  element: ElementContext;
}

export interface CreateFeedbackRequest {
  appKey: string;
  pageUrl: string;
  markerXPercent: number;
  markerY: number;
  comment: string;
  element: ElementContext;
}

export interface ApproveFeedbackRequest {
  approverId: string;
}

export interface RejectFeedbackRequest {
  approverId: string;
  reason?: string;
}

export interface FeedbackRoomEvent {
  appKey: string;
  pageUrl: string;
  item: FeedbackItem;
  eventType: "created" | "updated" | "deleted";
}

export interface DispatchPayload {
  feedbackId: string;
  version: number;
  appKey: string;
  pageUrl: string;
  comment: string;
  element: ElementContext;
  createdBy: string;
  approvedBy?: string;
}

export interface DispatchResult {
  accepted: boolean;
  provider: "gemini";
  externalId?: string;
  message?: string;
}

export interface FeedbackQuery {
  appKey: string;
  pageUrl: string;
  includeResolved?: boolean;
}
