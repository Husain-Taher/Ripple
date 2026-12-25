import React from 'react';
import { Glass } from './Glass';
import { Lamp } from './Lamp';
import { Leaf } from './Leaf';
import type { RippleObjectState, RippleTheme } from '../tokens/tokens';

export interface TodayGlanceProps {
  likelyWaterMl: number;
  highWaterMl?: number;
  energyWh: number;
  carbonGrams: number;
  dropTrigger?: number;
  state?: RippleObjectState;
  theme?: RippleTheme;
  summaryLine?: string;
  onSeeWeek?: () => void;
}

function getDefaultSummary(state: RippleObjectState): string {
  switch (state) {
    case 'empty':
      return 'No AI replies recorded today yet.';
    case 'loading':
      return 'Estimating today’s usage…';
    case 'paused':
      return 'Tracking is paused. Resume anytime.';
    case 'error':
      return 'This AI site changed, so Ripple cannot read replies right now.';
    case 'active':
    default:
      return 'Most of today came from 3 large requests.';
  }
}

export const TodayGlance: React.FC<TodayGlanceProps> = ({
  likelyWaterMl,
  highWaterMl,
  energyWh,
  carbonGrams,
  dropTrigger = 0,
  state = 'active',
  theme = 'light',
  summaryLine,
  onSeeWeek,
}) => {
  return (
    <section
      data-theme={theme}
      className="ripple-root"
      aria-label="Today at a glance"
      style={{
        width: '100%',
        maxWidth: 360,
        boxSizing: 'border-box',
        padding: 16,
        borderRadius: 16,
        border: '1px solid var(--ripple-border)',
      }}
    >
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 8,
        }}
      >
        <h2
          className="ripple-display"
          style={{ margin: 0, fontSize: 20, fontWeight: 700, color: 'var(--ripple-ink)' }}
        >
          Today
        </h2>
      </header>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
          gap: 4,
          alignItems: 'start',
        }}
      >
        <Glass
          likelyMl={likelyWaterMl}
          {...(highWaterMl !== undefined ? { highMl: highWaterMl } : {})}
          dropTrigger={dropTrigger}
          state={state}
          size={88}
        />
        <Lamp energyWh={energyWh} state={state} size={88} />
        <Leaf carbonGrams={carbonGrams} state={state} size={88} />
      </div>

      <p
        style={{
          margin: '10px 0 12px',
          fontSize: 14,
          lineHeight: 1.4,
          color: 'var(--ripple-ink-muted)',
        }}
      >
        {summaryLine ?? getDefaultSummary(state)}
      </p>

      {onSeeWeek && (
        <button
          type="button"
          onClick={onSeeWeek}
          style={{
            width: '100%',
            padding: '10px 14px',
            borderRadius: 10,
            border: '1px solid var(--ripple-border)',
            background: 'var(--ripple-surface-elevated)',
            color: 'var(--ripple-ink)',
            fontFamily: 'var(--ripple-font-body)',
            fontSize: 14,
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          See my week
        </button>
      )}
    </section>
  );
};
