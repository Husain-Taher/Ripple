import type { SiteAdapter } from './types';

function textOf(el: Element | null | undefined): string {
  return ((el as HTMLElement | null)?.innerText ?? el?.textContent ?? '').trim();
}

const COMPOSER_SELECTOR = [
  'textarea[placeholder*="ask" i]',
  'textarea[placeholder*="message" i]',
  'textarea[placeholder*="chat" i]',
  'textarea[placeholder*="prompt" i]',
  '[contenteditable="true"][role="textbox"]',
  '[data-testid*="prompt" i]',
  'main textarea',
].join(', ');

const REPLY_SELECTOR = [
  '[data-message-author-role="assistant"]',
  '[data-role="assistant"]',
  '[data-author="assistant"]',
  '[class*="assistant-message" i]',
  '[class*="bot-message" i]',
  '[class*="ai-message" i]',
  'main .prose',
  'main .markdown',
].join(', ');

const USER_SELECTOR = [
  '[data-message-author-role="user"]',
  '[data-role="user"]',
  '[data-author="user"]',
  '[class*="user-message" i]',
  '[class*="human-message" i]',
].join(', ');

/**
 * Universal adaptive AI chat adapter.
 * Detects chat-like interfaces on any AI website (DeepSeek, Grok, Mistral, Poe,
 * Open WebUI, LibreChat, etc.) without hardcoding per-site selectors.
 */
export const universalAdapter: SiteAdapter = {
  provider: 'other',

  replies(root: ParentNode = document): HTMLElement[] {
    const candidates = Array.from(root.querySelectorAll<HTMLElement>(REPLY_SELECTOR));
    // Keep leaf reply containers (avoid counting both an outer wrapper and inner .prose)
    return candidates.filter((el) => {
      const len = textOf(el).length;
      if (len < 8) return false;
      return !candidates.some((other) => other !== el && el.contains(other));
    });
  },

  lastUserText(root: ParentNode = document): string {
    const users = root.querySelectorAll<HTMLElement>(USER_SELECTOR);
    return textOf(users.item(users.length - 1));
  },

  userMessageCount(root: ParentNode = document): number {
    return root.querySelectorAll(USER_SELECTOR).length;
  },

  isStreaming(root: ParentNode = document): boolean {
    return Boolean(
      root.querySelector(
        'button[aria-label*="Stop" i], button[data-testid*="stop" i], [aria-busy="true"], [data-streaming="true"]',
      ),
    );
  },

  replyKey(el: HTMLElement, index: number): string {
    return (
      el.getAttribute('data-message-id') ??
      el.getAttribute('data-id') ??
      el.getAttribute('id') ??
      `u:${index}`
    );
  },

  model(root: ParentNode = document): string {
    const selector = root.querySelector(
      '[data-testid*="model" i], button[aria-label*="model" i]',
    );
    return textOf(selector) || 'unknown';
  },

  healthy(root: ParentNode = document): boolean {
    return Boolean(root.querySelector(COMPOSER_SELECTOR) || root.querySelector(REPLY_SELECTOR));
  },
};
