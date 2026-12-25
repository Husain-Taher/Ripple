import { describe, expect, it } from 'vitest';
import { estimate, total } from '../index';

const base = {
  id: 'a',
  time: 0,
  provider: 'chatgpt',
  model: 'unknown',
  charsIn: 100,
  charsOut: 200,
  source: 'browser',
} as const;

describe('@ripple/engine', () => {
  it('keeps ranges ordered (low <= likely <= high) for every size', () => {
    for (const charsOut of [10, 2000, 9000]) {
      const fp = estimate({ ...base, charsOut });
      for (const r of [fp.energyWh, fp.waterMl, fp.carbonG]) {
        expect(r.low).toBeLessThanOrEqual(r.likely);
        expect(r.likely).toBeLessThanOrEqual(r.high);
      }
    }
  });

  it('classifies small, medium, and large requests from output length', () => {
    expect(estimate({ ...base, charsOut: 200 }).size).toBe('small');
    expect(estimate({ ...base, charsOut: 2000 }).size).toBe('medium');
    expect(estimate({ ...base, charsOut: 9000 }).size).toBe('large');
  });

  it('falls back to rough basis for unmeasured providers', () => {
    const fp = estimate({ ...base, provider: 'claude' });
    expect(fp.basis).toBe('rough');
    expect(fp.factorVersion).toBe('2026.12.1');
  });

  it('sums ranges with total()', () => {
    const sum = total([
      { low: 0.1, likely: 0.3, high: 1.0 },
      { low: 0.2, likely: 0.4, high: 2.0 },
    ]);
    expect(sum.low).toBeCloseTo(0.3);
    expect(sum.likely).toBeCloseTo(0.7);
    expect(sum.high).toBeCloseTo(3.0);
  });

  it('uses token-scaled rough factors for coding agent logs', () => {
    const fp = estimate({
      id: 'claude_code:msg_1',
      time: 100,
      provider: 'claude',
      model: 'claude-3-7-sonnet',
      charsIn: 0,
      charsOut: 0,
      tokensIn: 1200,
      tokensOut: 2500,
      source: 'claude_code',
    });
    expect(fp.size).toBe('large');
    expect(fp.basis).toBe('rough');
    expect(fp.energyWh.likely).toBeCloseTo(0.3 * 5);
  });

  it('scales estimates with user activity (reasoning, code, and conversation depth)', () => {
    const simple = estimate({ ...base, charsOut: 600, turnCount: 1 });
    const complex = estimate({
      ...base,
      charsOut: 600,
      turnCount: 12,
      hasReasoning: true,
      hasCode: true,
    });
    expect(complex.energyWh.likely).toBeGreaterThan(simple.energyWh.likely);
    expect(complex.energyWh.low).toBeLessThanOrEqual(complex.energyWh.likely);
    expect(complex.energyWh.likely).toBeLessThanOrEqual(complex.energyWh.high);
  });
});
