import type { SiteAdapter } from './types';

function getTextLength(el: HTMLElement): number {
  return (el.innerText ?? el.textContent ?? '').trim().length;
}

export const chatgptAdapter: SiteAdapter = {
  provider: 'chatgpt',

  replies(root: ParentNode = document): HTMLElement[] {
    return Array.from(
      root.querySelectorAll<HTMLElement>('[data-message-author-role="assistant"]'),
    );
  },

  lastUserText(root: ParentNode = document): string {
    const userMessages = root.querySelectorAll<HTMLElement>('[data-message-author-role="user"]');
    const last = userMessages.item(userMessages.length - 1);
    return (last?.innerText ?? last?.textContent ?? '').trim();
  },

  userMessageCount(root: ParentNode = document): number {
    return root.querySelectorAll('[data-message-author-role="user"]').length;
  },

  isStreaming(root: ParentNode = document): boolean {
    return Boolean(
      root.querySelector(
        'button[data-testid="stop-button"], button[aria-label*="Stop streaming" i], .result-streaming',
      ),
    );
  },

  replyKey(el: HTMLElement, index: number): string {
    const messageId = el.getAttribute('data-message-id');
    if (messageId) return messageId;
    const turn = el.closest('[data-testid^="conversation-turn-"]');
    const turnId = turn?.getAttribute('data-testid');
    if (turnId) return `${turnId}:${index}`;
    return `idx:${index}`;
  },

  model(root: ParentNode = document): string {
    const switcher = root.querySelector<HTMLElement>(
      '[data-testid="model-switcher-dropdown-button"]',
    );
    const label = (switcher?.innerText ?? switcher?.textContent ?? '').trim();
    return label || 'unknown';
  },

  healthy(root: ParentNode = document): boolean {
    // Either a composer or existing conversation messages must be present.
    const hasComposer = Boolean(
      root.querySelector('#prompt-textarea, textarea[name="prompt-textarea"], form textarea'),
    );
    const hasMessages =
      root.querySelectorAll('[data-message-author-role]').length > 0;
    return hasComposer || hasMessages;
  },
};

export function measureReplyChars(el: HTMLElement): number {
  return getTextLength(el);
}
