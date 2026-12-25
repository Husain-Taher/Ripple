import type { SiteAdapter } from './types';

function textOf(el: Element | null | undefined): string {
  return ((el as HTMLElement | null)?.innerText ?? el?.textContent ?? '').trim();
}

export const perplexityAdapter: SiteAdapter = {
  provider: 'perplexity',

  replies(root: ParentNode = document): HTMLElement[] {
    return Array.from(
      root.querySelectorAll<HTMLElement>('[data-testid="answer"], .prose'),
    );
  },

  lastUserText(root: ParentNode = document): string {
    const users = root.querySelectorAll<HTMLElement>('[data-testid="query-text"], h1');
    return textOf(users.item(users.length - 1));
  },

  userMessageCount(root: ParentNode = document): number {
    return root.querySelectorAll('[data-testid="query-text"], h1').length;
  },

  isStreaming(root: ParentNode = document): boolean {
    return Boolean(root.querySelector('button[aria-label*="Stop generating" i]'));
  },

  replyKey(el: HTMLElement, index: number): string {
    return el.getAttribute('data-answer-id') ?? el.getAttribute('id') ?? `idx:${index}`;
  },

  model(root: ParentNode = document): string {
    const badge = root.querySelector('[data-testid="model-badge"]');
    return textOf(badge) || 'unknown';
  },

  healthy(root: ParentNode = document): boolean {
    const hasComposer = Boolean(
      root.querySelector('textarea[placeholder*="Ask" i], textarea'),
    );
    const hasMessages =
      root.querySelectorAll('[data-testid="answer"], [data-testid="query-text"]').length > 0;
    return hasComposer || hasMessages;
  },
};
