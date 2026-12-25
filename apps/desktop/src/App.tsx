import React, { useMemo, useState } from 'react';
import { Glass, Lamp, Leaf } from '@ripple/ui';
import { total } from '@ripple/engine';
import type { Footprint } from '@ripple/schema';
import { parseAgentLogLines } from './lib/agentLogs';

export function App() {
  const [source, setSource] = useState<'claude_code' | 'codex'>('claude_code');
  const [events, setEvents] = useState<Footprint[]>([]);
  const [seenIds] = useState(() => new Set<string>());
  const [scanStatus, setScanStatus] = useState<string>('Pick a local log folder to scan.');

  const water = useMemo(() => total(events.map((e) => e.waterMl)), [events]);
  const energy = useMemo(() => total(events.map((e) => e.energyWh)), [events]);
  const carbon = useMemo(() => total(events.map((e) => e.carbonG)), [events]);

  const handleFilesSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []).filter((f) => f.name.endsWith('.jsonl'));
    let added = 0;
    const next: Footprint[] = [];

    for (const file of files) {
      const text = await file.text();
      const parsed = parseAgentLogLines(text, source, seenIds);
      added += parsed.length;
      next.push(...parsed);
    }

    if (next.length > 0) {
      setEvents((prev) => [...prev, ...next]);
    }
    setScanStatus(
      added > 0
        ? `Added ${added} new agent ${added === 1 ? 'run' : 'runs'} (duplicates skipped).`
        : 'No new runs found (existing runs already counted).',
    );
  };

  return (
    <main
      className="ripple-root"
      style={{ minHeight: '100vh', padding: 32, boxSizing: 'border-box' }}
    >
      <div style={{ maxWidth: 680, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 24 }}>
        <header>
          <h1 className="ripple-display" style={{ margin: '0 0 6px', fontSize: 28 }}>
            Ripple Desktop · Coding Agents
          </h1>
          <p style={{ margin: 0, color: 'var(--ripple-ink-muted)', fontSize: 15 }}>
            Agent totals use token-scaled rough estimates and stay separate from browser chats so
            nothing double counts.
          </p>
        </header>

        <section
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
            gap: 12,
            padding: 20,
            borderRadius: 20,
            border: '1px solid var(--ripple-border)',
            background: 'var(--ripple-surface-elevated)',
          }}
        >
          <Glass
            likelyMl={water.likely}
            highMl={water.high}
            state={events.length === 0 ? 'empty' : 'active'}
          />
          <Lamp energyWh={energy.likely} state={events.length === 0 ? 'empty' : 'active'} />
          <Leaf carbonGrams={carbon.likely} state={events.length === 0 ? 'empty' : 'active'} />
        </section>

        <section
          style={{
            padding: 20,
            borderRadius: 16,
            border: '1px solid var(--ripple-border)',
            background: 'var(--ripple-surface-elevated)',
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
            <label style={{ fontSize: 14, fontWeight: 700 }}>
              Agent tool:
              <select
                value={source}
                onChange={(e) => setSource(e.target.value as 'claude_code' | 'codex')}
                style={{ marginLeft: 8, padding: '6px 10px', borderRadius: 8 }}
              >
                <option value="claude_code">Claude Code</option>
                <option value="codex">Codex</option>
              </select>
            </label>

            <label
              style={{
                padding: '8px 14px',
                borderRadius: 10,
                background: 'var(--ripple-water)',
                color: 'var(--ripple-water-ink)',
                fontWeight: 700,
                fontSize: 14,
                cursor: 'pointer',
              }}
            >
              Choose log files (.jsonl)
              <input
                type="file"
                accept=".jsonl"
                multiple
                onChange={handleFilesSelected}
                style={{ display: 'none' }}
              />
            </label>
          </div>
          <p style={{ margin: 0, fontSize: 13, color: 'var(--ripple-ink-muted)' }}>{scanStatus}</p>
        </section>

        <section
          style={{
            padding: 16,
            borderRadius: 16,
            border: '1px solid var(--ripple-border)',
            fontSize: 13,
            color: 'var(--ripple-ink-muted)',
          }}
        >
          <strong>Local models:</strong> The Tauri service listens only on{' '}
          <code>127.0.0.1:41932</code> and requires an <code>X-Ripple-Token</code> header.
        </section>
      </div>
    </main>
  );
}
