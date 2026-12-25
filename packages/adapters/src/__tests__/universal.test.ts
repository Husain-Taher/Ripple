// @vitest-environment jsdom
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { universalAdapter } from '../universal';
import { watch } from '../watcher';

describe('@ripple/adapters universalAdapter', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    vi.restoreAllMocks();
  });

  it('automatically detects and reads any generic AI chat page after user sends', () => {
    document.body.innerHTML = `
      <main>
        <button data-testid="model-picker">DeepSeek-R1</button>
        <div class="chat-history"></div>
        <textarea placeholder="Ask anything..."></textarea>
      </main>
    `;

    expect(universalAdapter.healthy(document)).toBe(true);
    expect(universalAdapter.model(document)).toBe('DeepSeek-R1');

    const onInteraction = vi.fn();
    const handle = watch(universalAdapter, { onInteraction });

    // Type a prompt into the composer and press Enter
    const textarea = document.querySelector('textarea')!;
    textarea.value = 'Write a quick sort in TypeScript';
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));

    // Simulate AI reply with thinking + code block
    const history = document.querySelector('.chat-history')!;
    const reply = document.createElement('div');
    reply.className = 'prose';
    reply.id = 'msg-99';
    reply.innerHTML = `
      <details><summary>Thought</summary>Thinking step...</details>
      <pre><code>function sort(a: number[]) { return a.sort(); }</code></pre>
    `;
    history.appendChild(reply);

    handle.flush();
    expect(onInteraction).toHaveBeenCalledTimes(1);
    expect(onInteraction).toHaveBeenCalledWith(
      expect.objectContaining({
        provider: 'other',
        model: 'DeepSeek-R1',
        charsIn: 'Write a quick sort in TypeScript'.length,
        hasCode: true,
        hasReasoning: true,
      }),
    );
    handle.stop();
  });
});
