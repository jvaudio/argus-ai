import type { FeedbackItem } from '../core/models';

export function markerStyle(item: FeedbackItem): Record<string, string> {
  const topPx = item.elementPayload.isFixedOrSticky ? item.markerY : item.markerY - window.scrollY;
  return {
    position: 'fixed',
    left: `${item.markerXPercent}%`,
    top: `${topPx}px`,
    transform: 'translate(-50%, -50%)',
  };
}
