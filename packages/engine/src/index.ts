import type { Footprint, Interaction, Range } from '@ripple/schema';
import factors from '../../../data/factors/v1.json';

interface ProviderFactorEntry {
  basis: string;
  energyWh: number[];
  waterMl: number[];
  carbonG: number[];
}

const range = (values: number[], size: Footprint['size']): Range => {
  const [low = 0, likely = 0, high = 0] = values;
  if (size === 'large') return { low: likely, likely: high, high: high * 2 };
  if (size === 'medium') return { low, likely: likely * 2, high };
  return { low, likely, high };
};

const scaleRange = (r: Range, multiplier: number): Range => ({
  low: r.low * multiplier,
  likely: r.likely * multiplier,
  high: r.high * multiplier,
});

export function classifySize(charsOut: number, tokensOut?: number): Footprint['size'] {
  if (tokensOut !== undefined) {
    if (tokensOut > 1500) return 'large';
    if (tokensOut > 400) return 'medium';
    return 'small';
  }
  if (charsOut > factors.largeOutputChars) return 'large';
  if (charsOut > factors.mediumOutputChars) return 'medium';
  return 'small';
}

export function estimate(interaction: Interaction): Footprint {
  const table = factors.providers as Record<string, ProviderFactorEntry>;
  const f = table[interaction.provider] ?? table.other!;
  const size = classifySize(interaction.charsOut, interaction.tokensOut);

  // Agent runs & local HTTP calls use token-scaled rough factors rather than single-chat medians.
  const isAgentOrLocal =
    interaction.source !== undefined && interaction.source !== 'browser';

  if (isAgentOrLocal && interaction.tokensOut !== undefined) {
    const tokenUnits = Math.max(0.25, interaction.tokensOut / 500);
    return {
      ...interaction,
      size,
      basis: 'rough',
      factorVersion: factors.version,
      energyWh: scaleRange(range(f.energyWh, 'small'), tokenUnits),
      waterMl: scaleRange(range(f.waterMl, 'small'), tokenUnits),
      carbonG: scaleRange(range(f.carbonG, 'small'), tokenUnits),
    };
  }

  const basis: Footprint['basis'] =
    f.basis === 'provider' || f.basis === 'method' ? f.basis : 'rough';

  return {
    ...interaction,
    size,
    basis,
    factorVersion: factors.version,
    energyWh: range(f.energyWh, size),
    waterMl: range(f.waterMl, size),
    carbonG: range(f.carbonG, size),
  };
}

export const total = (rows: Range[]): Range =>
  rows.reduce(
    (acc, r) => ({
      low: acc.low + r.low,
      likely: acc.likely + r.likely,
      high: acc.high + r.high,
    }),
    { low: 0, likely: 0, high: 0 },
  );
