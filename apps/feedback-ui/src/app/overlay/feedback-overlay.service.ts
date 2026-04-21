import { Injectable, OnDestroy, computed, signal } from '@angular/core';
import { FeedbackApiClient } from '../core/feedback-api.client';
import type { FeedbackItem, PendingFeedback } from '../core/models';
import { getRuntimeConfig } from '../core/runtime-config';
import { getMarkerY, inspectElement, isInteractiveElement } from '../utils/element-inspector.util';

@Injectable({ providedIn: 'root' })
export class FeedbackOverlayService implements OnDestroy {
  readonly config = getRuntimeConfig();

  readonly expanded = signal(false);
  readonly active = signal(false);
  readonly markersVisible = signal(true);
  readonly blockInteractions = signal(true);
  readonly showSettings = signal(false);
  readonly copied = signal(false);
  readonly frozen = signal(false);

  readonly items = signal<FeedbackItem[]>([]);
  readonly pending = signal<PendingFeedback | null>(null);
  readonly selected = signal<FeedbackItem | null>(null);
  readonly statusMessage = signal<string>('');

  readonly visibleItems = computed(() => this.items().filter((item) => item.status !== 'rejected' && item.status !== 'dispatched'));

  private captureListener?: (event: MouseEvent) => void;

  constructor(private readonly apiClient: FeedbackApiClient) {}

  async initialize(): Promise<void> {
    try {
      await this.refreshItems();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to load feedback';
      this.statusMessage.set(message);
    }

    this.apiClient.connect(this.config, async () => {
      await this.refreshItems();
    });
  }

  ngOnDestroy(): void {
    this.stopCaptureMode();
    this.apiClient.disconnect();
  }

  async refreshItems(): Promise<void> {
    this.items.set(await this.apiClient.list(this.config));
  }

  openToolbar(): void {
    this.expanded.set(true);
    this.startCaptureMode();
  }

  closeToolbar(): void {
    this.expanded.set(false);
    this.showSettings.set(false);
    this.stopCaptureMode();
  }

  toggleSettings(): void {
    this.showSettings.update((current) => !current);
  }

  toggleFreeze(): void {
    const next = !this.frozen();
    this.frozen.set(next);
    if (next) {
      document.documentElement.classList.add('feedback-freeze-animations');
      return;
    }

    document.documentElement.classList.remove('feedback-freeze-animations');
  }

  toggleMarkers(): void {
    this.markersVisible.update((current) => !current);
  }

  setSelected(item: FeedbackItem): void {
    this.selected.set(item);
  }

  clearSelection(): void {
    this.selected.set(null);
  }

  clearTransientState(): void {
    this.pending.set(null);
    this.selected.set(null);
    this.statusMessage.set('');
  }

  clearPending(): void {
    this.pending.set(null);
  }

  shouldShowReviewActions(item: FeedbackItem): boolean {
    if (!this.config.requiresSecondApprover) {
      return false;
    }

    return item.status === 'submitted' && item.createdBy !== this.config.currentUserId;
  }

  async approve(item: FeedbackItem): Promise<void> {
    await this.apiClient.approve(this.config, item.id);
    this.selected.set(null);
    await this.refreshItems();
  }

  async reject(item: FeedbackItem): Promise<void> {
    await this.apiClient.reject(this.config, item.id);
    this.selected.set(null);
    await this.refreshItems();
  }

  async submitPending(comment: string): Promise<void> {
    const pending = this.pending();
    if (!pending) {
      return;
    }

    const trimmed = comment.trim();
    await this.apiClient.create(this.config, {
      markerXPercent: pending.markerXPercent,
      markerY: pending.markerY,
      comment: trimmed.length > 0 ? trimmed : '(no text)',
      element: pending.element,
    });

    this.pending.set(null);
    await this.refreshItems();
  }

  async copyMarkdown(): Promise<void> {
    const markdown = this.visibleItems()
      .map((item, index) => {
        const statusSuffix = this.config.requiresSecondApprover ? ` (status: ${item.status})` : '';
        return `### ${index + 1}. ${item.comment}${statusSuffix}\n- Element: \`${item.elementPayload.domPath}\`\n- Reporter: ${item.createdBy}`;
      })
      .join('\n\n');

    await navigator.clipboard.writeText(markdown || '_No feedback captured yet._');
    this.copied.set(true);
    this.statusMessage.set('Copied markdown export');

    window.setTimeout(() => {
      this.copied.set(false);
      this.statusMessage.set('');
    }, 1500);
  }

  private startCaptureMode(): void {
    if (this.captureListener) {
      return;
    }

    this.active.set(true);
    this.captureListener = (event) => {
      this.handleCaptureClick(event);
    };

    document.addEventListener('click', this.captureListener, true);
  }

  private stopCaptureMode(): void {
    this.active.set(false);
    this.pending.set(null);

    if (!this.captureListener) {
      return;
    }

    document.removeEventListener('click', this.captureListener, true);
    this.captureListener = undefined;
  }

  private handleCaptureClick(event: MouseEvent): void {
    if (!this.active() || this.pending()) {
      return;
    }

    const target = event.target;
    if (!(target instanceof HTMLElement)) {
      return;
    }

    if (this.isFeedbackUiNode(target)) {
      return;
    }

    if (isInteractiveElement(target) && this.blockInteractions()) {
      event.preventDefault();
      event.stopPropagation();
    }

    const markerXPercent = (event.clientX / window.innerWidth) * 100;
    const markerY = getMarkerY(target, event);
    const element = inspectElement(target, event);

    this.pending.set({ markerXPercent, markerY, element });
    event.preventDefault();
  }

  private isFeedbackUiNode(target: HTMLElement): boolean {
    return Boolean(
      target.closest(
        '[data-feedback-toolbar],[data-annotation-popup],[data-annotation-marker],[data-feedback-settings]',
      ),
    );
  }
}
