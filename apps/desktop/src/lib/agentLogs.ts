import type { Footprint, Interaction } from '@ripple/schema';
import { estimate } from '@ripple/engine';

interface UsageFields {
  input_tokens?: number;
  output_tokens?: number;
  prompt_tokens?: number;
  completion_tokens?: number;
}

interface RawLogLine {
  id?: string;
  uuid?: string;
  messageId?: string;
  timestamp?: string | number;
  model?: string;
  type?: string;
  usage?: UsageFields;
  message?: {
    id?: string;
    model?: string;
    usage?: UsageFields;
  };
}

/**
 * Parses Claude Code or Codex JSONL log lines into deduplicated Footprints.
 * Uses the log's own message ID so rescanning the same folder never double counts.
 */
export function parseAgentLogLines(
  jsonl: string,
  source: 'claude_code' | 'codex',
  seenIds: Set<string>,
): Footprint[] {
  const results: Footprint[] = [];
  const provider = source === 'claude_code' ? 'claude' : 'chatgpt';

  for (const rawLine of jsonl.split(/\r?\n/)) {
    const trimmed = rawLine.trim();
    if (!trimmed) continue;

    let parsed: RawLogLine;
    try {
      parsed = JSON.parse(trimmed) as RawLogLine;
    } catch {
      continue;
    }

    const usage = parsed.message?.usage ?? parsed.usage;
    if (!usage) continue;

    const tokensIn = usage.input_tokens ?? usage.prompt_tokens ?? 0;
    const tokensOut = usage.output_tokens ?? usage.completion_tokens ?? 0;
    if (tokensIn === 0 && tokensOut === 0) continue;

    const rawId = parsed.message?.id ?? parsed.messageId ?? parsed.uuid ?? parsed.id;
    if (!rawId) continue;

    const eventId = `${source}:${rawId}`;
    if (seenIds.has(eventId)) continue;
    seenIds.add(eventId);

    const time =
      typeof parsed.timestamp === 'number'
        ? parsed.timestamp
        : typeof parsed.timestamp === 'string'
          ? Date.parse(parsed.timestamp) || Date.now()
          : Date.now();

    const interaction: Interaction = {
      id: eventId,
      time,
      provider,
      model: parsed.message?.model ?? parsed.model ?? 'unknown',
      charsIn: 0,
      charsOut: 0,
      tokensIn,
      tokensOut,
      source,
    };

    results.push(estimate(interaction));
  }

  return results;
}
