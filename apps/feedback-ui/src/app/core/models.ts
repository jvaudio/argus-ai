export type FeedbackStatus = 'submitted' | 'approved' | 'rejected' | 'dispatched' | 'dispatch_failed';

export interface ElementPayload {
  tagName: string;
  domPath: string;
  classList: string[];
  textSnippet?: string;
  ariaLabel?: string;
  role?: string;
  computedStyles: Record<string, string>;
  boundingRect: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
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
  approvedAt?: string;
  dispatchedAt?: string;
  createdAt: string;
  elementPayload: ElementPayload;
}

export interface PendingFeedback {
  markerXPercent: number;
  markerY: number;
  element: ElementPayload;
}

export interface RuntimeConfig {
  apiBaseUrl: string;
  socketBaseUrl: string;
  appKey: string;
  requiresSecondApprover: boolean;
  currentUserId: string;
}
