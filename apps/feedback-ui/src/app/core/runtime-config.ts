import type { RuntimeConfig } from './models';

declare global {
  interface Window {
    __FEEDBACK_CONFIG__?: Partial<RuntimeConfig>;
  }
}

function loadUserIdFromStorage(): string {
  const key = 'feedback-platform:user-id';
  const existing = window.localStorage.getItem(key);
  if (existing) {
    return existing;
  }

  const generated = `user-${Math.random().toString(36).slice(2, 10)}`;
  window.localStorage.setItem(key, generated);
  return generated;
}

export function getRuntimeConfig(): RuntimeConfig {
  const injected = window.__FEEDBACK_CONFIG__ ?? {};

  return {
    apiBaseUrl: injected.apiBaseUrl ?? 'http://localhost:3000/api',
    socketBaseUrl: injected.socketBaseUrl ?? 'http://localhost:3000/feedback',
    appKey: injected.appKey ?? 'staging-demo',
    requiresSecondApprover: Boolean(injected.requiresSecondApprover),
    currentUserId: injected.currentUserId ?? loadUserIdFromStorage(),
  };
}
