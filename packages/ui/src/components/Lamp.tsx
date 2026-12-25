import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import type { RippleObjectState } from '../tokens/tokens';

export interface LampProps {
  /** Likely energy usage in watt-hours (Wh). */
  energyWh: number;
  /** Visual state of the component. */
  state?: RippleObjectState;
  /** Width/height in pixels. */
  size?: number;
  /** Optional tap handler for "explanation only on tap". */
  onTap?: () => void;
}

/**
 * Converts watt-hours to minutes of lighting a 10 W LED bulb.
 * Example: 0.33 Wh -> ~2 min, 2.9 Wh -> ~17 min.
 */
export function energyWhToLedMinutes(wh: number): number {
  if (wh <= 0) return 0;
  return Math.max(1, Math.round((wh / 10) * 60));
}

function getStateLabel(state: RippleObjectState, energyWh: number): string {
  switch (state) {
    case 'empty':
      return '0 min';
    case 'loading':
      return 'Estimating…';
    case 'paused':
      return 'Paused';
    case 'error':
      return 'Site changed';
    case 'active':
    default: {
      const mins = energyWhToLedMinutes(energyWh);
      return `${mins} min`;
    }
  }
}

export const Lamp: React.FC<LampProps> = ({
  energyWh,
  state = 'active',
  size = 112,
  onTap,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const safeWh = state === 'active' ? Math.max(0, energyWh) : 0;
  // Calm glow scaling from 0 to 1 (saturates gently around 5 Wh = 30 min)
  const glowStrength = state === 'active' && safeWh > 0 ? Math.min(1, 0.25 + safeWh / 6) : 0;
  const mins = energyWhToLedMinutes(safeWh);

  const ariaDescription =
    state === 'active'
      ? `Energy: enough to light a 10 watt LED bulb for ${mins} minutes`
      : `Energy: ${getStateLabel(state, energyWh)}`;

  const Wrapper = onTap ? 'button' : 'figure';

  return (
    <Wrapper
      type={onTap ? 'button' : undefined}
      onClick={onTap}
      aria-label={ariaDescription}
      style={{
        display: 'inline-flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 6,
        margin: 0,
        padding: 8,
        background: 'transparent',
        border: 'none',
        color: 'var(--ripple-ink)',
        cursor: onTap ? 'pointer' : 'default',
        borderRadius: 12,
      }}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 120 120"
        fill="none"
        role="img"
        aria-hidden="true"
      >
        {/* Warm ambient halo */}
        <motion.circle
          cx="60"
          cy="48"
          r="34"
          fill="var(--ripple-lamp-glow)"
          initial={false}
          animate={{
            opacity: state === 'loading' ? 0.35 : glowStrength,
            scale: prefersReducedMotion ? 1 : 0.9 + glowStrength * 0.16,
          }}
          transition={{ duration: prefersReducedMotion ? 0.18 : 0.45, ease: 'easeOut' }}
          style={{ transformOrigin: '60px 48px' }}
        />

        {/* Bulb glass */}
        <motion.path
          d="M60 20 C44 20 34 31 34 45 C34 55 40 62 45 68 C47 71 48 75 48 78 L72 78 C72 75 73 71 75 68 C80 62 86 55 86 45 C86 31 76 20 60 20 Z"
          fill="var(--ripple-lamp)"
          stroke="var(--ripple-ink)"
          strokeWidth="3"
          strokeLinejoin="round"
          strokeDasharray={state === 'paused' || state === 'error' ? '5 4' : undefined}
          initial={false}
          animate={{
            fillOpacity: state === 'active' && safeWh > 0 ? 0.35 + glowStrength * 0.65 : 0.08,
            opacity: state === 'paused' ? 0.55 : 1,
          }}
          transition={{ duration: prefersReducedMotion ? 0.18 : 0.45, ease: 'easeOut' }}
        />

        {/* Inner filament */}
        <path
          d="M52 78 L52 58 L56 52 L60 58 L64 52 L68 58 L68 78"
          stroke="var(--ripple-ink)"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={state === 'paused' ? 0.5 : 0.85}
        />

        {/* Screw base */}
        <rect
          x="48"
          y="80"
          width="24"
          height="7"
          rx="3"
          stroke="var(--ripple-ink)"
          strokeWidth="2.5"
        />
        <rect
          x="50"
          y="89"
          width="20"
          height="6"
          rx="3"
          stroke="var(--ripple-ink)"
          strokeWidth="2.5"
        />
        <path
          d="M55 97 L65 97"
          stroke="var(--ripple-ink)"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </svg>

      <div style={{ textAlign: 'center', lineHeight: 1.2 }}>
        <div
          className="ripple-display"
          style={{ fontSize: 22, fontWeight: 700, color: 'var(--ripple-ink)' }}
        >
          {getStateLabel(state, energyWh)}
        </div>
        <div style={{ fontSize: 13, color: 'var(--ripple-ink-muted)', marginTop: 2 }}>
          Energy (10 W LED)
        </div>
      </div>
    </Wrapper>
  );
};
