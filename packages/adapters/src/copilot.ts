import type { SiteAdapter } from './types';

function textOf(el: Element | null | undefined): string {
  return ((el as HTMLElement | null)?.innerText ?? el?.textContent ?? '').trim();
}

export const copilotAdapter: SiteAdapter = {
  provider: 'copilot',

  replies(root: ParentNode = document): HTMLElement[] {
    return Array.from(
      root.querySelectorAll<HTMLElement>('[data-content="ai-message"], [data-testid="ai-message"]'),
    );
  },

  lastUserText(root: ParentNode = document): string {
    const users = root.querySelectorAll<HTMLElement>(
      '[data-content="user-message"], [data-testid="user-message"]',
    );
    return textOf(users.item(users.length - 1));
  },

  userMessageCount(root: ParentNode = document): number {
    return root.querySelectorAll(
      '[data-content="user-message"], [data-testid="user-message"]',
    ).length;
  },

  isStreaming(root: ParentNode = document): boolean {
    return Boolean(root.querySelector('button[aria-label*="Stop responding" i]'));
  },

  replyKey(el: HTMLElement, index: number): string {
    return el.getAttribute('data-message-id') ?? el.getAttribute('id') ?? `idx:${index}`;
  },

  model(): string {
    return 'unknown';
  },

  healthy(root: ParentNode = document): boolean {
    const hasComposer = Boolean(
      root.querySelector('#userInput, textarea[placeholder*="Message" i]'),
    );
    const hasMessages =
      root.querySelectorAll('[data-content="ai-message"], [data-content="user-message"]').length >
      0;
    return hasComposer || hasMessages;
  },
};
