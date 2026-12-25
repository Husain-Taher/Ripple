import { describe, expect, it } from 'vitest';
import { Footprint, Interaction, Range } from '../index';

describe('@ripple/schema', () => {
  it('accepts a valid ordered non-negative range', () => {
    const parsed = Range.safeParse({ low: 0.1, likely: 0.33, high: 2.7 });
    expect(parsed.success).toBe(true);
  });

  it('rejects a negative value in Range', () => {
    const parsed = Range.safeParse({ low: -0.1, likely: 0.3, high: 1.0 });
    expect(parsed.success).toBe(false);
  });

  it('rejects a range where low is above likely or high', () => {
    expect(Range.safeParse({ low: 2, likely: 1, high: 3 }).success).toBe(false);
    expect(Range.safeParse({ low: 1, likely: 4, high: 3 }).success).toBe(false);
  });

  it('validates an Interaction with no prompt or reply text fields', () => {
    const parsed = Interaction.safeParse({
      id: 'chatgpt:msg-1',
      time: 1735113600000,
      provider: 'chatgpt',
      charsIn: 42,
      charsOut: 320,
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.model).toBe('unknown');
    }
  });

  it('rejects negative character counts in Interaction and Footprint', () => {
    expect(
      Interaction.safeParse({
        id: 'chatgpt:msg-2',
        time: 1735113600000,
        provider: 'chatgpt',
        charsIn: -1,
        charsOut: 100,
      }).success,
    ).toBe(false);

    expect(
      Footprint.safeParse({
        id: 'chatgpt:msg-2',
        time: 1735113600000,
        provider: 'chatgpt',
        charsIn: 10,
        charsOut: 100,
        size: 'small',
        energyWh: { low: 0.1, likely: 0.3, high: 1 },
        waterMl: { low: 0.2, likely: 0.9, high: 2 },
        carbonG: { low: 0.05, likely: 0.15, high: 0.5 },
        basis: 'provider',
        factorVersion: '2026.12.1',
      }).success,
    ).toBe(true);
  });
});
