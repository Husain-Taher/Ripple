import type { Footprint, Interaction, Range } from '@ripple/schema';
import factors from '../../../data/factors/v1.json';

interface ProviderFactorEntry {
  basis: string;
  energyWh: number[];
  waterMl: number[];
  carbonG: number[];
}

const scaleRange = (r: Range, multiplier: number): Range => ({
  low: r.low * multiplier,
  likely: r.likely * multiplier,
  high: r.high * multiplier,
});

const baseRange = (values: number[]): Range => {
  const [low = 0, likely = 0, high = 0] = values;
  return { low, likely, high };
};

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

/**
 * Computes an activity-aware multiplier from actual prompt/reply lengths,
 * conversation depth (turnCount), and detected reasoning/code complexity.
 */
function activityMultiplier(interaction: Interaction): number {
  // Anchor: ~600 output chars (~150 tokens) corresponds to 1.0x median query.
  const outputFactor = Math.max(0.45, Math.min(8, interaction.charsOut / 600));
  const inputFactor = Math.min(1.5, interaction.charsIn / 2400);
  const contextFactor = interaction.turnCount ? Math.min(1.2, interaction.turnCount * 0.04) : 0;
  const reasoningBoost = interaction.hasReasoning ? 1.45 : 1.0;
  const codeBoost = interaction.hasCode ? 1.15 : 1.0;

  return (outputFactor + inputFactor * 0.35 + contextFactor) * reasoningBoost * codeBoost;
}

export function estimate(interaction: Interaction): Footprint {
  const table = factors.providers as Record<string, ProviderFactorEntry>;
  const f = table[interaction.provider] ?? table.other!;
  const size = classifySize(interaction.charsOut, interaction.tokensOut);

  const isAgentOrLocal =
    interaction.source !== undefined && interaction.source !== 'browser';

  if (isAgentOrLocal && interaction.tokensOut !== undefined) {
    const tokenUnits = Math.max(0.25, interaction.tokensOut / 500);
    return {
      ...interaction,
      size,
      basis: 'rough',
      factorVersion: factors.version,
      energyWh: scaleRange(baseRange(f.energyWh), tokenUnits),
      waterMl: scaleRange(baseRange(f.waterMl), tokenUnits),
      carbonG: scaleRange(baseRange(f.carbonG), tokenUnits),
    };
  }

  const mult = activityMultiplier(interaction);
  const basis: Footprint['basis'] =
    f.basis === 'provider' || f.basis === 'method' ? f.basis : 'rough';

  const applyActivity = (values: number[]): Range => {
    const [low = 0, likely = 0, high = 0] = values;
    const estLow = low * Math.max(0.5, mult * 0.75);
    const estLikely = likely * mult;
    const estHigh = Math.max(estLikely * 1.35, high * Math.max(1, mult * 0.55));
    return {
      low: Math.min(estLow, estLikely),
      likely: estLikely,
      high: Math.max(estLikely, estHigh),
    };
  };

  return {
    ...interaction,
    size,
    basis,
    factorVersion: factors.version,
    energyWh: applyActivity(f.energyWh),
    waterMl: applyActivity(f.waterMl),
    carbonG: applyActivity(f.carbonG),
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
