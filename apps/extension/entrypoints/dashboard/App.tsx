import React, { useEffect, useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Glass, Lamp, Leaf, type RippleTheme } from '@ripple/ui';
import { total } from '@ripple/engine';
import type { Footprint } from '@ripple/schema';
import {
  db,
  deleteAllData,
  exportEventsToCsv,
  startOfTodayMs,
} from '../../lib/db';
import { habitSuggestion, story } from '../../lib/story';

type SelectedObject = 'water' | 'energy' | 'carbon' | null;

interface DayBucket {
  dateKey: string;
  label: string;
  small: number;
  medium: number;
  large: number;
  totalEnergy: number;
}

function buildSevenDayBuckets(rows: Footprint[]): DayBucket[] {
  const buckets: DayBucket[] = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  for (let offset = 6; offset >= 0; offset -= 1) {
    const d = new Date(today);
    d.setDate(today.getDate() - offset);
    const key = d.toISOString().slice(0, 10);
    const label = offset === 0 ? 'Today' : d.toLocaleDateString(undefined, { weekday: 'short' });
    buckets.push({ dateKey: key, label, small: 0, medium: 0, large: 0, totalEnergy: 0 });
  }

  const byKey = new Map(buckets.map((b) => [b.dateKey, b]));
  for (const r of rows) {
    const key = new Date(r.time).toISOString().slice(0, 10);
    const bucket = byKey.get(key);
    if (!bucket) continue;
    bucket[r.size] += r.energyWh.likely;
    bucket.totalEnergy += r.energyWh.likely;
  }

  return buckets;
}

export function App() {
  const [theme, setTheme] = useState<RippleTheme>('light');
  const [selectedObj, setSelectedObj] = useState<SelectedObject>(null);
  const [selectedDayKey, setSelectedDayKey] = useState<string | null>(null);
  const [dismissedTip, setDismissedTip] = useState(false);
  const [showHowTo, setShowHowTo] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    setTheme(mq.matches ? 'dark' : 'light');
    const listener = (e: MediaQueryListEvent) => setTheme(e.matches ? 'dark' : 'light');
    mq.addEventListener('change', listener);
    return () => mq.removeEventListener('change', listener);
  }, []);

  const sevenDaysAgo = useMemo(() => {
    const d = new Date(startOfTodayMs());
    d.setDate(d.getDate() - 6);
    return d.getTime();
  }, []);

  const weekRows = useLiveQuery(
    () => db.events.where('time').aboveOrEqual(sevenDaysAgo).toArray(),
    [sevenDaysAgo],
  );

  const todayStart = startOfTodayMs();
  const todayRows = useMemo(
    () => (weekRows ?? []).filter((r) => r.time >= todayStart),
    [weekRows, todayStart],
  );

  const water = total(todayRows.map((r) => r.waterMl));
  const energy = total(todayRows.map((r) => r.energyWh));
  const carbon = total(todayRows.map((r) => r.carbonG));

  const buckets = useMemo(() => buildSevenDayBuckets(weekRows ?? []), [weekRows]);
  const maxDayEnergy = Math.max(1, ...buckets.map((b) => b.totalEnergy));
  const selectedDay = buckets.find((b) => b.dateKey === selectedDayKey) ?? null;
  const suggestion = useMemo(() => habitSuggestion(todayRows), [todayRows]);

  const handleExportCsv = async () => {
    const csv = await exportEventsToCsv();
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ripple-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDeleteAll = async () => {
    await deleteAllData();
    setConfirmDelete(false);
    setSelectedObj(null);
  };

  return (
    <div
      data-theme={theme}
      className="ripple-root"
      style={{ minHeight: '100vh', padding: '32px 20px 64px', boxSizing: 'border-box' }}
    >
      <main style={{ maxWidth: 680, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 40 }}>
        {/* Question 1: How much today? */}
        <section aria-labelledby="q1-heading">
          <h1 id="q1-heading" className="ripple-display" style={{ fontSize: 28, margin: '0 0 8px' }}>
            How much today?
          </h1>
          <p style={{ margin: '0 0 20px', color: 'var(--ripple-ink-muted)', fontSize: 16 }}>
            {story(todayRows)}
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
              size={120}
              state={todayRows.length === 0 ? 'empty' : 'active'}
              onTap={() => setSelectedObj((v) => (v === 'water' ? null : 'water'))}
            />
            <Lamp
              energyWh={energy.likely}
              size={120}
              state={todayRows.length === 0 ? 'empty' : 'active'}
              onTap={() => setSelectedObj((v) => (v === 'energy' ? null : 'energy'))}
            />
            <Leaf
              carbonGrams={carbon.likely}
              size={120}
              state={todayRows.length === 0 ? 'empty' : 'active'}
              onTap={() => setSelectedObj((v) => (v === 'carbon' ? null : 'carbon'))}
            />
          </div>

          {selectedObj && (
            <div
              role="region"
              aria-live="polite"
              style={{
                marginTop: 12,
                padding: 14,
                borderRadius: 12,
                border: '1px solid var(--ripple-border)',
                background: 'var(--ripple-surface-elevated)',
                fontSize: 14,
                lineHeight: 1.5,
              }}
            >
              {selectedObj === 'water' && (
                <span>
                  Likely about <strong>{water.likely.toFixed(1)} mL</strong>, could be up to{' '}
                  <strong>{water.high.toFixed(1)} mL</strong> (low estimate{' '}
                  {water.low.toFixed(1)} mL). Includes cooling and power generation where reported.
                </span>
              )}
              {selectedObj === 'energy' && (
                <span>
                  Likely about <strong>{energy.likely.toFixed(2)} Wh</strong>, could be up to{' '}
                  <strong>{energy.high.toFixed(2)} Wh</strong> (low estimate{' '}
                  {energy.low.toFixed(2)} Wh). Shown as minutes lighting a 10 W LED bulb.
                </span>
              )}
              {selectedObj === 'carbon' && (
                <span>
                  Likely about <strong>{carbon.likely.toFixed(2)} g</strong> CO2e, could be up to{' '}
                  <strong>{carbon.high.toFixed(2)} g</strong> (low estimate{' '}
                  {carbon.low.toFixed(2)} g).
                </span>
              )}
            </div>
          )}
        </section>

        {/* Question 2: What made it big? */}
        <section aria-labelledby="q2-heading">
          <h2 id="q2-heading" className="ripple-display" style={{ fontSize: 24, margin: '0 0 8px' }}>
            What made it big?
          </h2>
          <p style={{ margin: '0 0 16px', color: 'var(--ripple-ink-muted)', fontSize: 15 }}>
            Your last 7 days, split by small, medium, and large requests. Tap any day.
          </p>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
              gap: 10,
              alignItems: 'end',
              height: 180,
              padding: 16,
              borderRadius: 20,
              border: '1px solid var(--ripple-border)',
              background: 'var(--ripple-surface-elevated)',
            }}
          >
            {buckets.map((b) => {
              const totalH = Math.max(6, Math.round((b.totalEnergy / maxDayEnergy) * 120));
              const smallH = b.totalEnergy > 0 ? Math.round((b.small / b.totalEnergy) * totalH) : 0;
              const medH = b.totalEnergy > 0 ? Math.round((b.medium / b.totalEnergy) * totalH) : 0;
              const largeH = Math.max(0, totalH - smallH - medH);

              return (
                <button
                  key={b.dateKey}
                  type="button"
                  onClick={() => setSelectedDayKey(b.dateKey)}
                  aria-label={`${b.label}: ${b.totalEnergy.toFixed(1)} watt-hours`}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'flex-end',
                    gap: 8,
                    height: '100%',
                    background: 'transparent',
                    border: 'none',
                    cursor: 'pointer',
                    padding: 0,
                    color: 'var(--ripple-ink)',
                  }}
                >
                  <div
                    style={{
                      width: '100%',
                      maxWidth: 36,
                      height: totalH,
                      borderRadius: 8,
                      overflow: 'hidden',
                      display: 'flex',
                      flexDirection: 'column-reverse',
                      background: 'var(--ripple-border)',
                    }}
                  >
                    <div style={{ height: smallH, background: 'var(--ripple-leaf)' }} />
                    <div style={{ height: medH, background: 'var(--ripple-water)' }} />
                    <div style={{ height: largeH, background: 'var(--ripple-lamp)' }} />
                  </div>
                  <span style={{ fontSize: 12, color: 'var(--ripple-ink-muted)' }}>{b.label}</span>
                </button>
              );
            })}
          </div>

          {selectedDay && (
            <p style={{ marginTop: 10, fontSize: 14, color: 'var(--ripple-ink-muted)' }}>
              <strong>{selectedDay.label}:</strong> {selectedDay.totalEnergy.toFixed(2)} Wh likely
              ({selectedDay.large.toFixed(2)} Wh from large requests,{' '}
              {selectedDay.medium.toFixed(2)} Wh from medium, {selectedDay.small.toFixed(2)} Wh
              from small).
            </p>
          )}
        </section>

        {/* Question 3: What can I try? */}
        {!dismissedTip && (
          <section aria-labelledby="q3-heading">
            <h2 id="q3-heading" className="ripple-display" style={{ fontSize: 24, margin: '0 0 8px' }}>
              What can I try?
            </h2>
            <div
              style={{
                padding: 20,
                borderRadius: 20,
                border: '1px solid var(--ripple-border)',
                background: 'var(--ripple-surface-elevated)',
              }}
            >
              <div style={{ fontSize: 17, fontWeight: 700, marginBottom: 6 }}>
                {suggestion.title}
              </div>
              <p style={{ margin: '0 0 12px', color: 'var(--ripple-ink-muted)', fontSize: 14 }}>
                {suggestion.detail}
              </p>
              {showHowTo && (
                <p
                  style={{
                    margin: '0 0 12px',
                    padding: 12,
                    borderRadius: 10,
                    background: 'var(--ripple-surface)',
                    fontSize: 14,
                  }}
                >
                  {suggestion.howTo}
                </p>
              )}
              <div style={{ display: 'flex', gap: 10 }}>
                <button
                  type="button"
                  onClick={() => setShowHowTo((v) => !v)}
                  style={{
                    padding: '8px 14px',
                    borderRadius: 10,
                    border: 'none',
                    background: 'var(--ripple-water)',
                    color: 'var(--ripple-water-ink)',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {showHowTo ? 'Got it' : 'Show me how'}
                </button>
                <button
                  type="button"
                  onClick={() => setDismissedTip(true)}
                  style={{
                    padding: '8px 14px',
                    borderRadius: 10,
                    border: '1px solid var(--ripple-border)',
                    background: 'transparent',
                    color: 'var(--ripple-ink)',
                    cursor: 'pointer',
                  }}
                >
                  Dismiss
                </button>
              </div>
            </div>
          </section>
        )}

        {/* How we know (collapsed by default) */}
        <section>
          <details
            style={{
              padding: 16,
              borderRadius: 16,
              border: '1px solid var(--ripple-border)',
              background: 'var(--ripple-surface-elevated)',
            }}
          >
            <summary style={{ cursor: 'pointer', fontWeight: 700, fontSize: 15 }}>
              How we know
            </summary>
            <div
              style={{
                marginTop: 12,
                fontSize: 14,
                lineHeight: 1.5,
                color: 'var(--ripple-ink-muted)',
              }}
            >
              <p>
                Ripple estimates each reply from its length and published figures (OpenAI July 2026
                sample, Google May 2025 median) or rough EcoLogits-style ranges when a provider has
                no published figure. Factor version: <code>2026.12.1</code>.
              </p>
              <p>
                Hidden reasoning steps and background agent calls cannot all be seen from a browser,
                and providers measure water with different boundaries—so Ripple never ranks
                providers against each other.
              </p>
            </div>
          </details>
        </section>

        {/* Settings & data controls */}
        <footer
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 12,
            alignItems: 'center',
            justifyContent: 'space-between',
            borderTop: '1px solid var(--ripple-border)',
            paddingTop: 20,
          }}
        >
          <button
            type="button"
            onClick={handleExportCsv}
            style={{
              padding: '8px 14px',
              borderRadius: 10,
              border: '1px solid var(--ripple-border)',
              background: 'var(--ripple-surface-elevated)',
              color: 'var(--ripple-ink)',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Export CSV
          </button>

          {!confirmDelete ? (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              style={{
                padding: '8px 14px',
                borderRadius: 10,
                border: '1px solid var(--ripple-border)',
                background: 'transparent',
                color: 'var(--ripple-ink-muted)',
                cursor: 'pointer',
              }}
            >
              Delete all my data
            </button>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 13 }}>Erase local history?</span>
              <button
                type="button"
                onClick={handleDeleteAll}
                style={{
                  padding: '6px 12px',
                  borderRadius: 8,
                  border: 'none',
                  background: 'var(--ripple-ink)',
                  color: 'var(--ripple-surface)',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Yes, delete
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                style={{
                  padding: '6px 12px',
                  borderRadius: 8,
                  border: '1px solid var(--ripple-border)',
                  background: 'transparent',
                  color: 'var(--ripple-ink)',
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
            </div>
          )}
        </footer>
      </main>
    </div>
  );
}
