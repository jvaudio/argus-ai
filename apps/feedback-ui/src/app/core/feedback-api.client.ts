import { Injectable } from '@angular/core';
import { io, type Socket } from 'socket.io-client';
import type { ElementPayload, FeedbackItem, RuntimeConfig } from './models';

@Injectable({ providedIn: 'root' })
export class FeedbackApiClient {
  private socket: Socket | null = null;
  private readonly connectivityMessage =
    'Unable to reach the feedback API. Verify FEEDBACK_API_BASE_URL and backend availability.';

  private async parseJson<T>(response: Response): Promise<T> {
    try {
      return (await response.json()) as T;
    } catch {
      throw new Error(this.connectivityMessage);
    }
  }

  async list(config: RuntimeConfig): Promise<FeedbackItem[]> {
    const query = new URLSearchParams({
      appKey: config.appKey,
      pageUrl: window.location.href,
    });

    const response = await fetch(`${config.apiBaseUrl}/feedback?${query.toString()}`, {
      headers: {
        'x-user-id': config.currentUserId,
      },
    });

    if (!response.ok) {
      throw new Error(`Unable to list feedback (${response.status})`);
    }

    return this.parseJson<FeedbackItem[]>(response);
  }

  async create(config: RuntimeConfig, payload: { markerXPercent: number; markerY: number; comment: string; element: ElementPayload }): Promise<FeedbackItem> {
    const response = await fetch(`${config.apiBaseUrl}/feedback`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-user-id': config.currentUserId,
      },
      body: JSON.stringify({
        appKey: config.appKey,
        pageUrl: window.location.href,
        ...payload,
      }),
    });

    if (!response.ok) {
      throw new Error(`Unable to create feedback (${response.status})`);
    }

    return this.parseJson<FeedbackItem>(response);
  }

  async approve(config: RuntimeConfig, id: string): Promise<FeedbackItem> {
    const response = await fetch(`${config.apiBaseUrl}/feedback/${id}/approve`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-user-id': config.currentUserId,
      },
      body: JSON.stringify({ approverId: config.currentUserId }),
    });

    if (!response.ok) {
      throw new Error(`Unable to approve feedback (${response.status})`);
    }

    return this.parseJson<FeedbackItem>(response);
  }

  async reject(config: RuntimeConfig, id: string): Promise<FeedbackItem> {
    const response = await fetch(`${config.apiBaseUrl}/feedback/${id}/reject`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-user-id': config.currentUserId,
      },
      body: JSON.stringify({ approverId: config.currentUserId }),
    });

    if (!response.ok) {
      throw new Error(`Unable to reject feedback (${response.status})`);
    }

    return this.parseJson<FeedbackItem>(response);
  }

  connect(config: RuntimeConfig, onEvent: () => Promise<void>): void {
    if (this.socket) {
      return;
    }

    this.socket = io(config.socketBaseUrl, {
      transports: ['websocket'],
    });

    this.socket.on('connect', () => {
      this.socket?.emit('join-room', {
        appKey: config.appKey,
        pageUrl: window.location.href,
      });
    });

    this.socket.on('feedback-event', () => {
      void onEvent();
    });
  }

  disconnect(): void {
    this.socket?.disconnect();
    this.socket = null;
  }
}
