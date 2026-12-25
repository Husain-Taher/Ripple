import type { SiteAdapter } from './types';

function textOf(el: Element | null | undefined): string {
  return ((el as HTMLElement | null)?.innerText ?? el?.textContent ?? '').trim();
}

export const claudeAdapter: SiteAdapter = {
  provider: 'claude',

  replies(root: ParentNode = document): HTMLElement[] {
    return Array.from(
      root.querySelectorAll<HTMLElement>(
        '[data-testid="assistant-message"], .font-claude-message, [data-is-streaming]',
      ),
    );
  },

  lastUserText(root: ParentNode = document): string {
    const users = root.querySelectorAll<HTMLElement>('[data-testid="user-message"]');
    return textOf(users.item(users.length - 1));
  },

  userMessageCount(root: ParentNode = document): number {
    return root.querySelectorAll('[data-testid="user-message"]').length;
  },

  isStreaming(root: ParentNode = document): boolean {
    return Boolean(
      root.querySelector('[data-is-streaming="true"], button[aria-label*="Stop response" i]'),
    );
  },

  replyKey(el: HTMLElement, index: number): string {
    return (
      el.getAttribute('data-message-id') ??
      el.closest('[data-testid^="message-"]')?.getAttribute('data-testid') ??
      `idx:${index}`
    );
  },

  model(root: ParentNode = document): string {
    const btn = root.querySelector('[data-testid="model-selector-dropdown"]');
    return textOf(btn) || 'unknown';
  },

  healthy(root: ParentNode = document): boolean {
    const hasComposer = Boolean(
      root.querySelector('[contenteditable="true"].ProseMirror, fieldset textarea'),
    );
    const hasMessages =
      root.querySelectorAll('[data-testid="user-message"], [data-testid="assistant-message"]')
        .length > 0;
    return hasComposer || hasMessages;
  },
};
