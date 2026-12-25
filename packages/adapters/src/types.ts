import type { Provider } from '@ripple/schema';

export interface SiteAdapter {
  provider: Extract<Provider, 'chatgpt' | 'claude' | 'gemini' | 'perplexity' | 'copilot'>;
  /** Assistant message elements currently on the page. */
  replies(root?: ParentNode): HTMLElement[];
  /** Length/text of the latest user prompt (measured for length only, never stored). */
  lastUserText(root?: ParentNode): string;
  /** Number of user messages currently on the page (used to detect a real user send). */
  userMessageCount(root?: ParentNode): number;
  /** True while the assistant is still streaming a reply. */
  isStreaming(root?: ParentNode): boolean;
  /** Stable key for an assistant message element so a reply is never double-counted. */
  replyKey(el: HTMLElement, index: number): string;
  /** Model name if visible on the page, otherwise 'unknown'. */
  model(root?: ParentNode): string;
  /** False if expected page selectors are missing (site layout changed). */
  healthy(root?: ParentNode): boolean;
}
