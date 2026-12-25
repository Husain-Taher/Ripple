import type { Interaction } from '@ripple/schema';
import { measureReplyChars } from './chatgpt';
import type { SiteAdapter } from './types';

export interface WatchCallbacks {
  onInteraction: (interaction: Interaction) => void;
  onHealthChange?: (healthy: boolean) => void;
}

export interface WatchHandle {
  stop: () => void;
  /** Exposed for deterministic unit testing without waiting on timers. */
  flush: () => void;
}

/**
 * Observes an AI chat page for finished assistant replies.
 * Never counts pre-existing history and requires at least one user send
 * after the watcher starts (so opening an old chat never inflates totals).
 */
export function watch(adapter: SiteAdapter, callbacks: WatchCallbacks): WatchHandle {
  const seen = new Set(
    adapter.replies().map((el, idx) => adapter.replyKey(el, idx)),
  );
  let initialUserCount = adapter.userMessageCount();
  let userSentSinceNav = false;
  let lastHealthy: boolean | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const checkHealth = () => {
    const isHealthy = adapter.healthy();
    if (isHealthy !== lastHealthy) {
      lastHealthy = isHealthy;
      callbacks.onHealthChange?.(isHealthy);
    }
    return isHealthy;
  };

  const check = () => {
    if (!checkHealth()) return;

    const currentUserCount = adapter.userMessageCount();
    if (currentUserCount > initialUserCount) {
      userSentSinceNav = true;
    }

    if (adapter.isStreaming()) {
      schedule();
      return;
    }

    if (!userSentSinceNav) {
      // Old conversation loaded without a new user send: mark as seen, do not count.
      adapter.replies().forEach((el, idx) => {
        seen.add(adapter.replyKey(el, idx));
      });
      initialUserCount = currentUserCount;
      return;
    }

    const replies = adapter.replies();
    replies.forEach((el, idx) => {
      const key = adapter.replyKey(el, idx);
      if (seen.has(key)) return;
      const charsOut = measureReplyChars(el);
      if (charsOut === 0) return;

      seen.add(key);
      callbacks.onInteraction({
        id: `${adapter.provider}:${key}`,
        time: Date.now(),
        provider: adapter.provider,
        model: adapter.model(),
        charsIn: adapter.lastUserText().length,
        charsOut,
        source: 'browser',
      });
    });
  };

  const schedule = () => {
    if (timer !== undefined) clearTimeout(timer);
    timer = setTimeout(check, 1500);
  };

  const onSubmitOrSend = () => {
    userSentSinceNav = true;
    schedule();
  };

  const observer = new MutationObserver(schedule);
  observer.observe(document.body, {
    childList: true,
    subtree: true,
    characterData: true,
  });

  document.addEventListener('submit', onSubmitOrSend, true);
  checkHealth();

  return {
    stop: () => {
      if (timer !== undefined) clearTimeout(timer);
      observer.disconnect();
      document.removeEventListener('submit', onSubmitOrSend, true);
    },
    flush: check,
  };
}
