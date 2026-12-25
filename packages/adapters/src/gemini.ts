import type { SiteAdapter } from './types';

function textOf(el: Element | null | undefined): string {
  return ((el as HTMLElement | null)?.innerText ?? el?.textContent ?? '').trim();
}

export const geminiAdapter: SiteAdapter = {
  provider: 'gemini',

  replies(root: ParentNode = document): HTMLElement[] {
    return Array.from(
      root.querySelectorAll<HTMLElement>('model-response, [data-response-id]'),
    );
  },

  lastUserText(root: ParentNode = document): string {
    const users = root.querySelectorAll<HTMLElement>('user-query, .user-query-text');
    return textOf(users.item(users.length - 1));
  },

  userMessageCount(root: ParentNode = document): number {
    return root.querySelectorAll('user-query, .user-query-text').length;
  },

  isStreaming(root: ParentNode = document): boolean {
    return Boolean(
      root.querySelector(
        'button[aria-label*="Stop generating" i], .loading-indicator, [aria-busy="true"]',
      ),
    );
  },

  replyKey(el: HTMLElement, index: number): string {
    return el.getAttribute('data-response-id') ?? el.getAttribute('id') ?? `idx:${index}`;
  },

  model(root: ParentNode = document): string {
    const selector = root.querySelector('[data-test-id="bard-mode-menu-button"]');
    return textOf(selector) || 'unknown';
  },

  healthy(root: ParentNode = document): boolean {
    const hasComposer = Boolean(
      root.querySelector('rich-textarea, [aria-label*="Enter a prompt" i]'),
    );
    const hasMessages =
      root.querySelectorAll('user-query, model-response, [data-response-id]').length > 0;
    return hasComposer || hasMessages;
  },
};
