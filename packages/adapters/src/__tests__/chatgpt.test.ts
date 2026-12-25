// @vitest-environment jsdom
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { chatgptAdapter } from '../chatgpt';
import { watch } from '../watcher';

const IDLE_HTML = `
  <main>
    <button data-testid="model-switcher-dropdown-button">GPT-4o</button>
    <div data-testid="conversation-turn-1">
      <div data-message-author-role="user" data-message-id="u1">Hello there</div>
    </div>
    <div data-testid="conversation-turn-2">
      <div data-message-author-role="assistant" data-message-id="a1">Hi! How can I help?</div>
    </div>
    <form><textarea id="prompt-textarea"></textarea></form>
  </main>
`;

const STREAMING_HTML = `
  <main>
    <div data-message-author-role="user" data-message-id="u1">Hello</div>
    <div data-message-author-role="assistant" data-message-id="a2">Thinking...</div>
    <button data-testid="stop-button">Stop</button>
    <form><textarea id="prompt-textarea"></textarea></form>
  </main>
`;

const BROKEN_HTML = `<main><div class="unknown-redesign">Oops</div></main>`;

describe('@ripple/adapters chatgptAdapter & watcher', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    vi.restoreAllMocks();
  });

  it('extracts replies, model, and user text length from idle fixture', () => {
    document.body.innerHTML = IDLE_HTML;

    expect(chatgptAdapter.healthy(document)).toBe(true);
    expect(chatgptAdapter.model(document)).toBe('GPT-4o');
    expect(chatgptAdapter.lastUserText(document)).toBe('Hello there');
    expect(chatgptAdapter.isStreaming(document)).toBe(false);
    expect(chatgptAdapter.replies(document)).toHaveLength(1);
    expect(chatgptAdapter.replyKey(chatgptAdapter.replies(document)[0]!, 0)).toBe('a1');
  });

  it('detects streaming and broken site layouts', () => {
    document.body.innerHTML = STREAMING_HTML;
    expect(chatgptAdapter.isStreaming(document)).toBe(true);

    document.body.innerHTML = BROKEN_HTML;
    expect(chatgptAdapter.healthy(document)).toBe(false);
  });

  it('does not count pre-existing history, and counts once after a user send', () => {
    document.body.innerHTML = IDLE_HTML;

    const onInteraction = vi.fn();
    const handle = watch(chatgptAdapter, { onInteraction });

    // Flushing existing history produces 0 events
    handle.flush();
    expect(onInteraction).not.toHaveBeenCalled();

    // Simulate user sending a new message + assistant replying
    const main = document.querySelector('main')!;
    const u2 = document.createElement('div');
    u2.setAttribute('data-message-author-role', 'user');
    u2.setAttribute('data-message-id', 'u2');
    u2.textContent = 'Explain tides briefly';
    main.appendChild(u2);

    const a2 = document.createElement('div');
    a2.setAttribute('data-message-author-role', 'assistant');
    a2.setAttribute('data-message-id', 'a2');
    a2.textContent = 'Tides are caused by the moon and sun.';
    main.appendChild(a2);

    handle.flush();
    expect(onInteraction).toHaveBeenCalledTimes(1);
    expect(onInteraction).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'chatgpt:localhost:a2',
        provider: 'chatgpt',
        model: 'GPT-4o',
        charsIn: 'Explain tides briefly'.length,
        charsOut: 'Tides are caused by the moon and sun.'.length,
      }),
    );

    // Flushing again does not double count
    handle.flush();
    expect(onInteraction).toHaveBeenCalledTimes(1);
    handle.stop();
  });

  it('detects Enter key send and article[data-turn="assistant"] replies', () => {
    document.body.innerHTML = `<main><div contenteditable="true" id="prompt-textarea"></div></main>`;
    const onInteraction = vi.fn();
    const handle = watch(chatgptAdapter, { onInteraction });

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));

    const main = document.querySelector('main')!;
    const turn = document.createElement('article');
    turn.setAttribute('data-turn', 'assistant');
    turn.setAttribute('data-testid', 'conversation-turn-2');
    turn.textContent = 'Here is a short answer.';
    main.appendChild(turn);

    handle.flush();
    expect(onInteraction).toHaveBeenCalledTimes(1);
    handle.stop();
  });
});
