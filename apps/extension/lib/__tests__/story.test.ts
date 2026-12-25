import { describe, expect, it } from 'vitest';
import { estimate } from '@ripple/engine';
import { habitSuggestion, story } from '../story';

describe('extension story helpers', () => {
  it('returns empty message when no replies exist', () => {
    expect(story([])).toContain('No AI replies yet today');
  });

  it('calls out large requests when they exceed half of today’s energy', () => {
    const rows = [
      estimate({ id: '1', time: 1, provider: 'chatgpt', model: 'unknown', charsIn: 50, charsOut: 8000, source: 'browser' }),
      estimate({ id: '2', time: 2, provider: 'chatgpt', model: 'unknown', charsIn: 50, charsOut: 200, source: 'browser' }),
    ];
    expect(story(rows)).toBe('Most of today came from 1 large request.');
  });

  it('suggests batching when there are many small requests', () => {
    const rows = Array.from({ length: 6 }, (_, i) =>
      estimate({
        id: `s-${i}`,
        time: i,
        provider: 'chatgpt',
        model: 'unknown',
        charsIn: 20,
        charsOut: 120,
        source: 'browser',
      }),
    );
    expect(story(rows)).toBe('Try asking related things in one message.');
    expect(habitSuggestion(rows).id).toBe('batch-questions');
  });
});
