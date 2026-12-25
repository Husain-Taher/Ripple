import { z } from 'zod';

export const Range = z
  .object({
    low: z.number().nonnegative(),
    likely: z.number().nonnegative(),
    high: z.number().nonnegative(),
  })
  .refine((r) => r.low <= r.likely && r.likely <= r.high, {
    message: 'Range must satisfy low <= likely <= high',
  });

export const Provider = z.enum([
  'chatgpt',
  'claude',
  'gemini',
  'perplexity',
  'copilot',
  'other',
]);

export const InteractionSource = z.enum([
  'browser',
  'claude_code',
  'codex',
  'local_http',
]);

export const Interaction = z.object({
  id: z.string().min(1),
  time: z.number().nonnegative(),
  provider: Provider,
  model: z.string().default('unknown'),
  charsIn: z.number().int().nonnegative(),
  charsOut: z.number().int().nonnegative(),
  tokensIn: z.number().int().nonnegative().optional(),
  tokensOut: z.number().int().nonnegative().optional(),
  source: InteractionSource.default('browser'),
  domain: z.string().optional(),
  hasReasoning: z.boolean().optional(),
  hasCode: z.boolean().optional(),
  turnCount: z.number().int().nonnegative().optional(),
});

export const Footprint = Interaction.extend({
  size: z.enum(['small', 'medium', 'large']),
  energyWh: Range,
  waterMl: Range,
  carbonG: Range,
  basis: z.enum(['provider', 'method', 'rough']),
  factorVersion: z.string().min(1),
});

export type Range = z.infer<typeof Range>;
export type Provider = z.infer<typeof Provider>;
export type InteractionSource = z.infer<typeof InteractionSource>;
export type Interaction = z.infer<typeof Interaction>;
export type Footprint = z.infer<typeof Footprint>;
