import React, { useEffect, useMemo, useState } from 'react';
import { Glass, Lamp, Leaf, TodayGlance, type RippleTheme } from '@ripple/ui';
import { estimate, total } from '@ripple/engine';
import type { Footprint, Provider } from '@ripple/schema';

type NavTab = 'today' | 'week' | 'extension' | 'agents' | 'deploy';
type DeployFrame = 'extension' | 'web' | 'desktop' | 'api';

const STORAGE_KEY = 'ripple:unified:events:v1';

interface RawLogLine {
  id?: string;
  uuid?: string;
  messageId?: string;
  timestamp?: string | number;
  model?: string;
  usage?: {
    input_tokens?: number;
    output_tokens?: number;
    prompt_tokens?: number;
    completion_tokens?: number;
  };
  message?: {
    id?: string;
    model?: string;
    usage?: {
      input_tokens?: number;
      output_tokens?: number;
      prompt_tokens?: number;
      completion_tokens?: number;
    };
  };
}

function parseAgentJsonl(
  jsonl: string,
  source: 'claude_code' | 'codex',
  seenIds: Set<string>,
): Footprint[] {
  const results: Footprint[] = [];
  const provider: Provider = source === 'claude_code' ? 'claude' : 'chatgpt';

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

    results.push(
      estimate({
        id: eventId,
        time,
        provider,
        model: parsed.message?.model ?? parsed.model ?? 'unknown',
        charsIn: 0,
        charsOut: 0,
        tokensIn,
        tokensOut,
        source,
      }),
    );
  }
  return results;
}

function loadStoredEvents(): Footprint[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Footprint[]) : [];
  } catch {
    return [];
  }
}

function summarizeStory(rows: Footprint[]): string {
  if (rows.length === 0) return 'No AI replies yet today. Ask something and watch the first drop.';
  const totalEnergy = rows.reduce((s, r) => s + r.energyWh.likely, 0);
  const large = rows.filter((r) => r.size === 'large');
  const largeEnergy = large.reduce((s, r) => s + r.energyWh.likely, 0);
  if (totalEnergy > 0 && largeEnergy > totalEnergy * 0.5) {
    return `Most of today came from ${large.length} large ${large.length === 1 ? 'request' : 'requests'}.`;
  }
  if (rows.filter((r) => r.size === 'small').length >= 6) {
    return 'Try asking related things in one message.';
  }
  return 'A light day so far.';
}

const DEPLOY_FRAMES: Record<
  DeployFrame,
  {
    title: string;
    subtitle: string;
    status: string;
    command: string;
    notes: string;
  }
> = {
  extension: {
    title: 'Browser Extension (Chrome / Edge MV3)',
    subtitle: 'Runs inside your existing browser—no separate browser window.',
    status: 'Built at apps/extension/.output/chrome-mv3',
    command: 'npm run build --workspace=@ripple/extension',
    notes:
      'Open chrome://extensions in your normal browser, enable Developer mode, click Load unpacked, and select apps/extension/.output/chrome-mv3.',
  },
  web: {
    title: 'Unified Web App',
    subtitle: 'Static Vite + React bundle for web hosting or local use.',
    status: 'Built at apps/web/dist',
    command: 'npm run build --workspace=@ripple/web',
    notes: 'Deploy apps/web/dist to Cloudflare Pages, Netlify, Vercel, or any static host.',
  },
  desktop: {
    title: 'Desktop App (Tauri)',
    subtitle: 'Native desktop window for coding agent logs & local 127.0.0.1 models.',
    status: 'Frontend built at apps/desktop/dist (Rust/Tauri ready)',
    command: 'cd apps/desktop && npx tauri build',
    notes: 'Requires Rust (rustup) for native binary packaging. Reads only folders you pick.',
  },
  api: {
    title: 'Optional Sync API (FastAPI + Postgres)',
    subtitle: 'Opt-in daily numeric totals & 50-user community average.',
    status: 'Ready at apps/api/main.py',
    command: 'apps\\api\\.venv\\Scripts\\uvicorn.exe main:app --app-dir apps/api --port 8000',
    notes: 'Never stores prompt text. Apply apps/api/schema.sql to Postgres for production.',
  },
};

const SUPPORTED_SITES = [
  { id: 'chatgpt', name: 'ChatGPT', url: 'https://chatgpt.com', defaultOn: true },
  { id: 'claude', name: 'Claude', url: 'https://claude.ai', defaultOn: false },
  { id: 'gemini', name: 'Gemini', url: 'https://gemini.google.com', defaultOn: false },
  { id: 'perplexity', name: 'Perplexity', url: 'https://www.perplexity.ai', defaultOn: false },
  { id: 'copilot', name: 'Copilot', url: 'https://copilot.microsoft.com', defaultOn: false },
] as const;

export function App() {
  const [theme, setTheme] = useState<RippleTheme>('light');
  const [tab, setTab] = useState<NavTab>('today');
  const [events, setEvents] = useState<Footprint[]>(() => loadStoredEvents());
  const [drops, setDrops] = useState(0);

  // Interactive prompt-length simulator inside Today
  const [provider, setProvider] = useState<Provider>('chatgpt');
  const [promptText, setPromptText] = useState('');
  const [replyChars, setReplyChars] = useState(420);

  // Extension site toggles
  const [enabledSites, setEnabledSites] = useState<Record<string, boolean>>({
    chatgpt: true,
    claude: false,
    gemini: false,
    perplexity: false,
    copilot: false,
  });

  // Agents log scanner
  const [agentSource, setAgentSource] = useState<'claude_code' | 'codex'>('claude_code');
  const [scanStatus, setScanStatus] = useState('Choose .jsonl log files from Claude Code or Codex.');

  // Deploy frame chooser
  const [frame, setFrame] = useState<DeployFrame>('extension');
  const [selectedObj, setSelectedObj] = useState<'water' | 'energy' | 'carbon' | null>(null);

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    setTheme(mq.matches ? 'dark' : 'light');
    const listener = (e: MediaQueryListEvent) => setTheme(e.matches ? 'dark' : 'light');
    mq.addEventListener('change', listener);
    return () => mq.removeEventListener('change', listener);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(events));
    } catch {
      // ignore storage quota errors
    }
  }, [events]);

  const browserEvents = useMemo(
    () => events.filter((e) => !e.source || e.source === 'browser'),
    [events],
  );
  const agentEvents = useMemo(
    () => events.filter((e) => e.source === 'claude_code' || e.source === 'codex'),
    [events],
  );

  const water = total(browserEvents.map((i) => i.waterMl));
  const energy = total(browserEvents.map((i) => i.energyWh));
  const carbon = total(browserEvents.map((i) => i.carbonG));

  const agentWater = total(agentEvents.map((i) => i.waterMl));
  const agentEnergy = total(agentEvents.map((i) => i.energyWh));
  const agentCarbon = total(agentEvents.map((i) => i.carbonG));

  const recordReply = (charsOut: number) => {
    const fp = estimate({
      id: `app:${Date.now()}:${Math.random().toString(36).slice(2, 7)}`,
      time: Date.now(),
      provider,
      model: 'manual',
      charsIn: promptText.trim().length || 80,
      charsOut,
      source: 'browser',
    });
    setDrops((d) => d + 1);
    setEvents((prev) => [...prev, fp]);
  };

  const handleAgentFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []).filter((f) => f.name.endsWith('.jsonl'));
    const seen = new Set(events.map((ev) => ev.id));
    let added = 0;
    const next: Footprint[] = [];

    for (const file of files) {
      const text = await file.text();
      const parsed = parseAgentJsonl(text, agentSource, seen);
      added += parsed.length;
      next.push(...parsed);
    }

    if (next.length > 0) setEvents((prev) => [...prev, ...next]);
    setScanStatus(
      added > 0
        ? `Added ${added} new agent ${added === 1 ? 'run' : 'runs'} (duplicates skipped).`
        : 'No new runs found (existing runs already counted).',
    );
  };

  const navItems: { id: NavTab; label: string }[] = [
    { id: 'today', label: 'Today' },
    { id: 'week', label: 'My Week' },
    { id: 'extension', label: 'Extension' },
    { id: 'agents', label: 'Coding Agents' },
    { id: 'deploy', label: 'Deploy Frame' },
  ];

  const activeFrame = DEPLOY_FRAMES[frame];

  return (
    <div
      data-theme={theme}
      className="ripple-root"
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexWrap: 'wrap',
      }}
    >
      {/* Sidebar */}
      <aside
        aria-label="Ripple navigation"
        style={{
          flex: '1 1 200px',
          maxWidth: 240,
          padding: 20,
          borderRight: '1px solid var(--ripple-border)',
          background: 'var(--ripple-surface-elevated)',
          boxSizing: 'border-box',
          display: 'flex',
          flexDirection: 'column',
          gap: 16,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span className="ripple-display" style={{ fontSize: 22, fontWeight: 700 }}>
            Ripple
          </span>
          <button
            type="button"
            onClick={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
            aria-label={theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme'}
            style={{
              padding: '5px 9px',
              borderRadius: 8,
              border: '1px solid var(--ripple-border)',
              background: 'transparent',
              color: 'var(--ripple-ink)',
              cursor: 'pointer',
              fontSize: 12,
            }}
          >
            {theme === 'light' ? 'Dark' : 'Light'}
          </button>
        </div>

        <nav style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {navItems.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => setTab(item.id)}
                style={{
                  textAlign: 'left',
                  padding: '10px 12px',
                  borderRadius: 10,
                  border: 'none',
                  background: active ? 'var(--ripple-water)' : 'transparent',
                  color: active ? 'var(--ripple-water-ink)' : 'var(--ripple-ink)',
                  fontWeight: active ? 700 : 400,
                  fontSize: 14,
                  cursor: 'pointer',
                }}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div style={{ marginTop: 'auto', fontSize: 12, color: 'var(--ripple-ink-muted)', lineHeight: 1.4 }}>
          No prompt text is ever stored. Length &amp; local totals only.
        </div>
      </aside>

      {/* Main Content */}
      <main
        style={{
          flex: '999 1 320px',
          minWidth: 0,
          padding: '28px 20px',
          boxSizing: 'border-box',
          maxWidth: 760,
        }}
      >
        {tab === 'today' && (
          <section aria-labelledby="today-heading" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div>
              <h1 id="today-heading" className="ripple-display" style={{ margin: '0 0 6px', fontSize: 28 }}>
                Today at a glance
              </h1>
              <p style={{ margin: 0, color: 'var(--ripple-ink-muted)', fontSize: 15 }}>
                Every AI reply uses something real. Watch a drop fall or log a reply length.
              </p>
            </div>

            <TodayGlance
              likelyWaterMl={water.likely}
              highWaterMl={water.high}
              energyWh={energy.likely}
              carbonGrams={carbon.likely}
              dropTrigger={drops}
              state={browserEvents.length === 0 ? 'empty' : 'active'}
              theme={theme}
              summaryLine={summarizeStory(browserEvents)}
              onSeeWeek={() => setTab('week')}
            />

            <div
              style={{
                padding: 18,
                borderRadius: 16,
                border: '1px solid var(--ripple-border)',
                background: 'var(--ripple-surface-elevated)',
                display: 'flex',
                flexDirection: 'column',
                gap: 12,
              }}
            >
              <div style={{ fontWeight: 700, fontSize: 15 }}>Try a reply</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
                <label style={{ fontSize: 13 }}>
                  AI tool:
                  <select
                    value={provider}
                    onChange={(e) => setProvider(e.target.value as Provider)}
                    style={{ marginLeft: 6, padding: '6px 8px', borderRadius: 8 }}
                  >
                    <option value="chatgpt">ChatGPT</option>
                    <option value="claude">Claude</option>
                    <option value="gemini">Gemini</option>
                    <option value="perplexity">Perplexity</option>
                    <option value="copilot">Copilot</option>
                  </select>
                </label>

                <label style={{ fontSize: 13 }}>
                  Reply size (chars):
                  <input
                    type="number"
                    min={10}
                    max={50000}
                    value={replyChars}
                    onChange={(e) => setReplyChars(Number(e.target.value) || 0)}
                    style={{ marginLeft: 6, width: 90, padding: '6px 8px', borderRadius: 8 }}
                  />
                </label>
              </div>

              <textarea
                rows={2}
                placeholder="Optional: paste a prompt here to measure its length (never stored)"
                value={promptText}
                onChange={(e) => setPromptText(e.target.value)}
                style={{
                  width: '100%',
                  boxSizing: 'border-box',
                  padding: 10,
                  borderRadius: 10,
                  border: '1px solid var(--ripple-border)',
                  background: 'var(--ripple-surface)',
                  color: 'var(--ripple-ink)',
                  fontFamily: 'var(--ripple-font-body)',
                }}
              />

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                <button
                  type="button"
                  onClick={() => recordReply(replyChars)}
                  style={{
                    padding: '10px 16px',
                    borderRadius: 10,
                    border: 'none',
                    background: 'var(--ripple-water)',
                    color: 'var(--ripple-water-ink)',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  Watch a reply drop
                </button>
                <button
                  type="button"
                  onClick={() => recordReply(7500)}
                  style={{
                    padding: '10px 16px',
                    borderRadius: 10,
                    border: '1px solid var(--ripple-border)',
                    background: 'transparent',
                    color: 'var(--ripple-ink)',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  Try a large request
                </button>
              </div>
            </div>
          </section>
        )}

        {tab === 'week' && (
          <section aria-labelledby="week-heading" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <h1 id="week-heading" className="ripple-display" style={{ margin: 0, fontSize: 28 }}>
              How much today?
            </h1>
            <p style={{ margin: 0, color: 'var(--ripple-ink-muted)', fontSize: 15 }}>
              Tap any object to see its low–likely–high range.
            </p>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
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
                state={browserEvents.length === 0 ? 'empty' : 'active'}
                onTap={() => setSelectedObj((v) => (v === 'water' ? null : 'water'))}
              />
              <Lamp
                energyWh={energy.likely}
                state={browserEvents.length === 0 ? 'empty' : 'active'}
                onTap={() => setSelectedObj((v) => (v === 'energy' ? null : 'energy'))}
              />
              <Leaf
                carbonGrams={carbon.likely}
                state={browserEvents.length === 0 ? 'empty' : 'active'}
                onTap={() => setSelectedObj((v) => (v === 'carbon' ? null : 'carbon'))}
              />
            </div>

            {selectedObj && (
              <div
                role="status"
                style={{
                  padding: 14,
                  borderRadius: 12,
                  border: '1px solid var(--ripple-border)',
                  background: 'var(--ripple-surface-elevated)',
                  fontSize: 14,
                }}
              >
                {selectedObj === 'water' &&
                  `Water: likely ${water.likely.toFixed(1)} mL, could be up to ${water.high.toFixed(1)} mL.`}
                {selectedObj === 'energy' &&
                  `Energy: likely ${energy.likely.toFixed(2)} Wh, could be up to ${energy.high.toFixed(2)} Wh.`}
                {selectedObj === 'carbon' &&
                  `Carbon: likely ${carbon.likely.toFixed(2)} g, could be up to ${carbon.high.toFixed(2)} g.`}
              </div>
            )}

            <div style={{ display: 'flex', gap: 10 }}>
              <button
                type="button"
                onClick={() => {
                  setEvents([]);
                  setSelectedObj(null);
                }}
                style={{
                  padding: '8px 14px',
                  borderRadius: 10,
                  border: '1px solid var(--ripple-border)',
                  background: 'transparent',
                  color: 'var(--ripple-ink)',
                  cursor: 'pointer',
                }}
              >
                Clear local history
              </button>
            </div>
          </section>
        )}

        {tab === 'extension' && (
          <section aria-labelledby="ext-heading" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <h1 id="ext-heading" className="ripple-display" style={{ margin: 0, fontSize: 28 }}>
              Browser Extension
            </h1>
            <p style={{ margin: 0, color: 'var(--ripple-ink-muted)', fontSize: 15 }}>
              Use Ripple inside your <strong>existing Chrome or Edge</strong>—no separate browser
              needed.
            </p>

            <div
              style={{
                padding: 18,
                borderRadius: 16,
                border: '1px solid var(--ripple-border)',
                background: 'var(--ripple-surface-elevated)',
                fontSize: 14,
                lineHeight: 1.6,
              }}
            >
              <strong>Install in 30 seconds:</strong>
              <ol style={{ margin: '8px 0 0', paddingLeft: 20 }}>
                <li>
                  Open <code>chrome://extensions</code> in your browser and turn on{' '}
                  <strong>Developer mode</strong>.
                </li>
                <li>
                  Click <strong>Load unpacked</strong> and select{' '}
                  <code>apps/extension/.output/chrome-mv3</code>.
                </li>
                <li>Pin Ripple and visit any enabled AI site below.</li>
              </ol>
            </div>

            <div
              style={{
                padding: 18,
                borderRadius: 16,
                border: '1px solid var(--ripple-border)',
                background: 'var(--ripple-surface-elevated)',
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
              }}
            >
              <strong style={{ fontSize: 15 }}>AI sites to track</strong>
              {SUPPORTED_SITES.map((site) => (
                <label
                  key={site.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '8px 10px',
                    borderRadius: 10,
                    border: '1px solid var(--ripple-border)',
                    cursor: 'pointer',
                  }}
                >
                  <span>
                    <strong>{site.name}</strong>{' '}
                    <span style={{ fontSize: 12, color: 'var(--ripple-ink-muted)' }}>
                      ({site.url})
                    </span>
                  </span>
                  <input
                    type="checkbox"
                    checked={Boolean(enabledSites[site.id])}
                    onChange={(e) =>
                      setEnabledSites((prev) => ({ ...prev, [site.id]: e.target.checked }))
                    }
                  />
                </label>
              ))}
            </div>
          </section>
        )}

        {tab === 'agents' && (
          <section aria-labelledby="agents-heading" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <h1 id="agents-heading" className="ripple-display" style={{ margin: 0, fontSize: 28 }}>
              Coding Agents
            </h1>
            <p style={{ margin: 0, color: 'var(--ripple-ink-muted)', fontSize: 15 }}>
              Scan Claude Code or Codex <code>.jsonl</code> logs using real token counts. Kept
              separate from browser totals so nothing double counts.
            </p>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                gap: 12,
                padding: 20,
                borderRadius: 20,
                border: '1px solid var(--ripple-border)',
                background: 'var(--ripple-surface-elevated)',
              }}
            >
              <Glass
                likelyMl={agentWater.likely}
                highMl={agentWater.high}
                state={agentEvents.length === 0 ? 'empty' : 'active'}
              />
              <Lamp
                energyWh={agentEnergy.likely}
                state={agentEvents.length === 0 ? 'empty' : 'active'}
              />
              <Leaf
                carbonGrams={agentCarbon.likely}
                state={agentEvents.length === 0 ? 'empty' : 'active'}
              />
            </div>

            <div
              style={{
                padding: 18,
                borderRadius: 16,
                border: '1px solid var(--ripple-border)',
                background: 'var(--ripple-surface-elevated)',
                display: 'flex',
                flexWrap: 'wrap',
                gap: 12,
                alignItems: 'center',
              }}
            >
              <label style={{ fontSize: 14, fontWeight: 700 }}>
                Tool:
                <select
                  value={agentSource}
                  onChange={(e) => setAgentSource(e.target.value as 'claude_code' | 'codex')}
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
                Choose .jsonl log files
                <input
                  type="file"
                  accept=".jsonl"
                  multiple
                  onChange={handleAgentFiles}
                  style={{ display: 'none' }}
                />
              </label>

              <div style={{ width: '100%', fontSize: 13, color: 'var(--ripple-ink-muted)' }}>
                {scanStatus}
              </div>
            </div>
          </section>
        )}

        {tab === 'deploy' && (
          <section aria-labelledby="deploy-heading" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <h1 id="deploy-heading" className="ripple-display" style={{ margin: 0, fontSize: 28 }}>
              Choose a deploy frame
            </h1>
            <p style={{ margin: 0, color: 'var(--ripple-ink-muted)', fontSize: 15 }}>
              Pick the target you want to package and deploy from this monorepo.
            </p>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {(Object.keys(DEPLOY_FRAMES) as DeployFrame[]).map((key) => {
                const active = frame === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setFrame(key)}
                    style={{
                      padding: '8px 14px',
                      borderRadius: 10,
                      border: '1px solid var(--ripple-border)',
                      background: active ? 'var(--ripple-water)' : 'var(--ripple-surface-elevated)',
                      color: active ? 'var(--ripple-water-ink)' : 'var(--ripple-ink)',
                      fontWeight: 700,
                      cursor: 'pointer',
                      fontSize: 13,
                    }}
                  >
                    {DEPLOY_FRAMES[key].title.split(' (')[0]}
                  </button>
                );
              })}
            </div>

            <div
              style={{
                padding: 20,
                borderRadius: 16,
                border: '1px solid var(--ripple-border)',
                background: 'var(--ripple-surface-elevated)',
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
              }}
            >
              <h2 className="ripple-display" style={{ margin: 0, fontSize: 20 }}>
                {activeFrame.title}
              </h2>
              <p style={{ margin: 0, fontSize: 14, color: 'var(--ripple-ink-muted)' }}>
                {activeFrame.subtitle}
              </p>
              <div style={{ fontSize: 13 }}>
                <strong>Artifact:</strong> {activeFrame.status}
              </div>
              <pre
                style={{
                  margin: 0,
                  padding: 12,
                  borderRadius: 10,
                  background: 'var(--ripple-surface)',
                  overflowX: 'auto',
                  fontSize: 13,
                }}
              >
                <code>{activeFrame.command}</code>
              </pre>
              <p style={{ margin: 0, fontSize: 13, color: 'var(--ripple-ink-muted)' }}>
                {activeFrame.notes}
              </p>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
