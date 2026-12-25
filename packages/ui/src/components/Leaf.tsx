import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import type { RippleObjectState } from '../tokens/tokens';

export interface LeafProps {
  /** Likely carbon footprint in grams of CO2e. */
  carbonGrams: number;
  /** Reference maximum in grams for soft shade scaling. */
  maxGrams?: number;
  /** Visual state of the component. */
  state?: RippleObjectState;
  /** Width/height in pixels. */
  size?: number;
  /** Optional tap handler for "explanation only on tap". */
  onTap?: () => void;
}

function formatGrams(grams: number): string {
  if (grams === 0) return '0 g';
  if (grams < 1) return `${grams.toFixed(1)} g`;
  return `${Math.round(grams)} g`;
}

function getStateLabel(state: RippleObjectState, carbonGrams: number): string {
  switch (state) {
    case 'empty':
      return '0 g';
    case 'loading':
      return 'Estimating…';
    case 'paused':
      return 'Paused';
    case 'error':
      return 'Site changed';
    case 'active':
    default:
      return formatGrams(carbonGrams);
  }
}

export const Leaf: React.FC<LeafProps> = ({
  carbonGrams,
  maxGrams = 30,
  state = 'active',
  size = 112,
  onTap,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const safeGrams = state === 'active' ? Math.max(0, carbonGrams) : 0;
  const shadeRatio =
    state === 'active' && safeGrams > 0 ? Math.min(1, 0.18 + safeGrams / maxGrams) : 0.06;

  const ariaDescription =
    state === 'active'
      ? `Carbon: likely ${formatGrams(safeGrams)}`
      : `Carbon: ${getStateLabel(state, carbonGrams)}`;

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
        {/* Soft background tint */}
        <motion.path
          d="M88 24 C52 24 28 46 28 76 C28 84 30 90 34 94 C38 98 44 100 52 100 C82 100 94 72 88 24 Z"
          fill="var(--ripple-leaf)"
          initial={false}
          animate={{
            fillOpacity: state === 'loading' ? 0.22 : shadeRatio,
            opacity: state === 'paused' ? 0.55 : 1,
          }}
          transition={{ duration: prefersReducedMotion ? 0.18 : 0.45, ease: 'easeOut' }}
        />

        {/* Leaf outline */}
        <path
          d="M88 24 C52 24 28 46 28 76 C28 84 30 90 34 94 C38 98 44 100 52 100 C82 100 94 72 88 24 Z"
          stroke="var(--ripple-ink)"
          strokeWidth="3"
          strokeLinejoin="round"
          strokeDasharray={state === 'paused' || state === 'error' ? '5 4' : undefined}
          opacity={state === 'paused' ? 0.55 : 1}
        />

        {/* Stem and central vein */}
        <path
          d="M24 104 C36 90 54 68 82 32"
          stroke="var(--ripple-ink)"
          strokeWidth="2.8"
          strokeLinecap="round"
          opacity={state === 'paused' ? 0.55 : 0.9}
        />
        <path
          d="M48 76 L46 60 M62 60 L58 46 M60 64 L74 66"
          stroke="var(--ripple-ink)"
          strokeWidth="2"
          strokeLinecap="round"
          opacity={state === 'paused' ? 0.45 : 0.75}
        />
      </svg>

      <div style={{ textAlign: 'center', lineHeight: 1.2 }}>
        <div
          className="ripple-display"
          style={{ fontSize: 22, fontWeight: 700, color: 'var(--ripple-ink)' }}
        >
          {getStateLabel(state, carbonGrams)}
        </div>
        <div style={{ fontSize: 13, color: 'var(--ripple-ink-muted)', marginTop: 2 }}>Carbon</div>
      </div>
    </Wrapper>
  );
};
