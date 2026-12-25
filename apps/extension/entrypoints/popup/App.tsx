import React, { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { TodayGlance, type RippleObjectState, type RippleTheme } from '@ripple/ui';
import { total } from '@ripple/engine';
import { browser } from 'wxt/browser';
import { db, getSetting, setSetting, startOfTodayMs } from '../../lib/db';
import { story } from '../../lib/story';
import { FirstRun } from './FirstRun';

export function App() {
  const [theme, setTheme] = useState<RippleTheme>('light');

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    setTheme(mq.matches ? 'dark' : 'light');
    const listener = (e: MediaQueryListEvent) => setTheme(e.matches ? 'dark' : 'light');
    mq.addEventListener('change', listener);
    return () => mq.removeEventListener('change', listener);
  }, []);

  const firstRunDone = useLiveQuery(() => getSetting<boolean>('firstRunDone', false), []);
  const paused = useLiveQuery(() => getSetting<boolean>('paused', false), []);
  const unhealthySites = useLiveQuery(
    () => db.siteHealth.filter((s) => !s.healthy).toArray(),
    [],
  );

  const start = startOfTodayMs();
  const rows = useLiveQuery(() => db.events.where('time').aboveOrEqual(start).toArray(), [start]);

  if (firstRunDone === undefined || paused === undefined) {
    return (
      <main data-theme={theme} className="ripple-root" style={{ width: 360, padding: 16 }}>
        <TodayGlance
          likelyWaterMl={0}
          energyWh={0}
          carbonGrams={0}
          state="loading"
          theme={theme}
        />
      </main>
    );
  }

  if (!firstRunDone) {
    return (
      <div data-theme={theme} className="ripple-root">
        <FirstRun onDone={() => setSetting('firstRunDone', true)} />
      </div>
    );
  }

  const state: RippleObjectState = paused
    ? 'paused'
    : rows === undefined
      ? 'loading'
      : rows.length === 0
        ? unhealthySites && unhealthySites.length > 0
          ? 'error'
          : 'empty'
        : 'active';

  const water = total((rows ?? []).map((r) => r.waterMl));
  const energy = total((rows ?? []).map((r) => r.energyWh));
  const carbon = total((rows ?? []).map((r) => r.carbonG));

  const openDashboard = () => {
    const url = browser.runtime.getURL('/dashboard.html');
    browser.tabs.create({ url });
  };

  return (
    <main
      data-theme={theme}
      className="ripple-root"
      style={{ width: 360, padding: 12, boxSizing: 'border-box' }}
    >
      <TodayGlance
        likelyWaterMl={water.likely}
        highWaterMl={water.high}
        energyWh={energy.likely}
        carbonGrams={carbon.likely}
        state={state}
        theme={theme}
        {...(rows ? { summaryLine: story(rows) } : {})}
        onSeeWeek={openDashboard}
      />

      {unhealthySites && unhealthySites.length > 0 && (
        <div
          role="status"
          style={{
            marginTop: 8,
            padding: '8px 10px',
            borderRadius: 10,
            border: '1px solid var(--ripple-border)',
            background: 'var(--ripple-surface-elevated)',
            fontSize: 12,
            color: 'var(--ripple-ink-muted)',
          }}
        >
          Paused on {unhealthySites.map((s) => s.provider).join(', ')}: site layout changed. Other
          sites keep working.
        </div>
      )}

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginTop: 8,
          padding: '0 4px',
          fontSize: 12,
          color: 'var(--ripple-ink-muted)',
        }}
      >
        <button
          type="button"
          onClick={() => setSetting('paused', !paused)}
          style={{
            background: 'transparent',
            border: 'none',
            padding: 0,
            color: 'var(--ripple-ink-muted)',
            textDecoration: 'underline',
            cursor: 'pointer',
            fontSize: 12,
          }}
        >
          {paused ? 'Resume tracking' : 'Pause tracking'}
        </button>
        <span>Estimates only · No text stored</span>
      </div>
    </main>
  );
}
