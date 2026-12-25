import { describe, expect, it } from 'vitest';
import { total } from '@ripple/engine';
import { parseAgentLogLines } from '../agentLogs';

const SAMPLE_CLAUDE_JSONL = `
{"uuid":"u1","timestamp":"2026-12-25T08:00:00Z","message":{"id":"msg_01","model":"claude-3-7-sonnet","usage":{"input_tokens":450,"output_tokens":1200}}}
{"uuid":"u2","timestamp":"2026-12-25T08:02:00Z","message":{"id":"msg_02","model":"claude-3-7-sonnet","usage":{"input_tokens":800,"output_tokens":2400}}}
`;

describe('desktop agent log parser', () => {
  it('parses token counts and never double counts on rescan', () => {
    const seen = new Set<string>();
    const firstScan = parseAgentLogLines(SAMPLE_CLAUDE_JSONL, 'claude_code', seen);
    expect(firstScan).toHaveLength(2);

    const firstTotal = total(firstScan.map((r) => r.energyWh));
    expect(firstTotal.likely).toBeGreaterThan(0);

    // Rescanning the exact same log returns 0 new events and changes no total
    const secondScan = parseAgentLogLines(SAMPLE_CLAUDE_JSONL, 'claude_code', seen);
    expect(secondScan).toHaveLength(0);
  });
});
