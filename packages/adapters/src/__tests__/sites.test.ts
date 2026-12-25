// @vitest-environment jsdom
import { describe, expect, it, beforeEach } from 'vitest';
import {
  claudeAdapter,
  geminiAdapter,
  perplexityAdapter,
  copilotAdapter,
  type SiteAdapter,
} from '../index';

interface SiteFixture {
  adapter: SiteAdapter;
  idleHtml: string;
  streamingHtml: string;
  brokenHtml: string;
  expectedModel: string;
  expectedKey: string;
}

const FIXTURES: SiteFixture[] = [
  {
    adapter: claudeAdapter,
    idleHtml: `
      <main>
        <button data-testid="model-selector-dropdown">Claude 3.7 Sonnet</button>
        <div data-testid="user-message">Summarize this</div>
        <div data-testid="assistant-message" data-message-id="c-1">Here is a summary.</div>
        <div contenteditable="true" class="ProseMirror"></div>
      </main>
    `,
    streamingHtml: `
      <main>
        <div data-testid="user-message">Summarize this</div>
        <div data-testid="assistant-message" data-is-streaming="true">Working...</div>
      </main>
    `,
    brokenHtml: `<main><div class="redesign">Changed</div></main>`,
    expectedModel: 'Claude 3.7 Sonnet',
    expectedKey: 'c-1',
  },
  {
    adapter: geminiAdapter,
    idleHtml: `
      <main>
        <button data-test-id="bard-mode-menu-button">2.5 Flash</button>
        <user-query>Explain photosynthesis</user-query>
        <model-response data-response-id="g-1">Plants convert sunlight into energy.</model-response>
        <rich-textarea></rich-textarea>
      </main>
    `,
    streamingHtml: `
      <main>
        <user-query>Explain</user-query>
        <model-response data-response-id="g-2" aria-busy="true">Thinking...</model-response>
      </main>
    `,
    brokenHtml: `<main><div class="redesign">Changed</div></main>`,
    expectedModel: '2.5 Flash',
    expectedKey: 'g-1',
  },
  {
    adapter: perplexityAdapter,
    idleHtml: `
      <main>
        <span data-testid="model-badge">Sonar</span>
        <div data-testid="query-text">What is ocean acidification?</div>
        <div data-testid="answer" data-answer-id="p-1">CO2 lowers ocean pH.</div>
        <textarea placeholder="Ask anything"></textarea>
      </main>
    `,
    streamingHtml: `
      <main>
        <div data-testid="query-text">What is ocean acidification?</div>
        <div data-testid="answer">Searching...</div>
        <button aria-label="Stop generating"></button>
      </main>
    `,
    brokenHtml: `<main><div class="redesign">Changed</div></main>`,
    expectedModel: 'Sonar',
    expectedKey: 'p-1',
  },
  {
    adapter: copilotAdapter,
    idleHtml: `
      <main>
        <div data-content="user-message">Draft an email</div>
        <div data-content="ai-message" data-message-id="m-1">Here is a short draft.</div>
        <textarea id="userInput"></textarea>
      </main>
    `,
    streamingHtml: `
      <main>
        <div data-content="user-message">Draft an email</div>
        <div data-content="ai-message">Drafting...</div>
        <button aria-label="Stop responding"></button>
      </main>
    `,
    brokenHtml: `<main><div class="redesign">Changed</div></main>`,
    expectedModel: 'unknown',
    expectedKey: 'm-1',
  },
];

describe('@ripple/adapters multi-site fixtures', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it.each(FIXTURES)(
    'handles idle, streaming, and broken states for $adapter.provider',
    ({ adapter, idleHtml, streamingHtml, brokenHtml, expectedModel, expectedKey }) => {
      document.body.innerHTML = idleHtml;
      expect(adapter.healthy(document)).toBe(true);
      expect(adapter.isStreaming(document)).toBe(false);
      expect(adapter.model(document)).toBe(expectedModel);
      const replies = adapter.replies(document);
      expect(replies).toHaveLength(1);
      expect(adapter.replyKey(replies[0]!, 0)).toBe(expectedKey);

      document.body.innerHTML = streamingHtml;
      expect(adapter.isStreaming(document)).toBe(true);

      document.body.innerHTML = brokenHtml;
      expect(adapter.healthy(document)).toBe(false);
    },
  );
});
