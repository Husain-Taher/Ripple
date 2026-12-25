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

function detectCode(el: HTMLElement): boolean {
  return Boolean(el.querySelector('pre, code'));
}

function detectReasoning(el: HTMLElement): boolean {
  return Boolean(
    el.querySelector(
      'details, [class*="thinking" i], [class*="reason" i], [data-testid*="thought" i]',
    ),
  );
}

function readActiveComposerLength(): number {
  const el = document.querySelector<HTMLElement>(
    '#prompt-textarea, textarea, [contenteditable="true"][role="textbox"], [contenteditable="true"]',
  );
  if (!el) return 0;
  if (el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement) {
    return el.value.trim().length;
  }
  return (el.innerText ?? el.textContent ?? '').trim().length;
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
  let lastCapturedPromptChars = 0;
  let lastHref = typeof location !== 'undefined' ? location.href : '';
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
    if (typeof location !== 'undefined' && location.href !== lastHref) {
      lastHref = location.href;
      initialUserCount = Math.min(initialUserCount, adapter.userMessageCount());
    }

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
      adapter.replies().forEach((el, idx) => {
        seen.add(adapter.replyKey(el, idx));
      });
      initialUserCount = currentUserCount;
      return;
    }

    const replies = adapter.replies();
    const domPromptLen = adapter.lastUserText().length;
    const charsIn = domPromptLen > 0 ? domPromptLen : lastCapturedPromptChars;
    const domain =
      typeof location !== 'undefined' && location.hostname ? location.hostname : undefined;

    replies.forEach((el, idx) => {
      const key = adapter.replyKey(el, idx);
      if (seen.has(key)) return;
      const charsOut = measureReplyChars(el);
      if (charsOut === 0) return;

      seen.add(key);
      callbacks.onInteraction({
        id: `${adapter.provider}:${domain ?? 'local'}:${key}`,
        time: Date.now(),
        provider: adapter.provider,
        model: adapter.model(),
        charsIn,
        charsOut,
        source: 'browser',
        ...(domain ? { domain } : {}),
        hasCode: detectCode(el),
        hasReasoning: detectReasoning(el),
        turnCount: Math.max(1, currentUserCount),
      });
    });
  };

  const schedule = () => {
    if (timer !== undefined) clearTimeout(timer);
    timer = setTimeout(check, 1500);
  };

  const markSent = () => {
    const len = readActiveComposerLength();
    if (len > 0) lastCapturedPromptChars = len;
    userSentSinceNav = true;
    schedule();
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
      markSent();
    }
  };

  const onClick = (e: MouseEvent) => {
    const target = e.target as Element | null;
    if (
      target?.closest(
        'button[data-testid="send-button"], button[aria-label*="Send" i], button[type="submit"]',
      )
    ) {
      markSent();
    }
  };

  const observer = new MutationObserver(schedule);
  observer.observe(document.body, {
    childList: true,
    subtree: true,
    characterData: true,
  });

  document.addEventListener('submit', markSent, true);
  document.addEventListener('keydown', onKeyDown, true);
  document.addEventListener('click', onClick, true);
  checkHealth();

  return {
    stop: () => {
      if (timer !== undefined) clearTimeout(timer);
      observer.disconnect();
      document.removeEventListener('submit', markSent, true);
      document.removeEventListener('keydown', onKeyDown, true);
      document.removeEventListener('click', onClick, true);
    },
    flush: check,
  };
}
