import React, { useId } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import type { RippleObjectState } from '../tokens/tokens';

export interface VesselSpec {
  id: 'teaspoon' | 'small cup' | 'glass' | 'bottle' | 'several bottles';
  name: string;
  capacityMl: number;
  bottleCount?: number;
}

const VESSEL_STEPS = [
  { id: 'teaspoon', name: 'teaspoon', capacityMl: 5 },
  { id: 'small cup', name: 'small cup', capacityMl: 50 },
  { id: 'glass', name: 'glass', capacityMl: 250 },
  { id: 'bottle', name: 'bottle', capacityMl: 1000 },
] as const;

/**
 * Selects the appropriate vessel on the vessel ladder so small totals (under 1 mL)
 * remain visible and large totals (> 1 L) count bottles cleanly.
 */
export function selectVessel(likelyMl: number): VesselSpec {
  const safe = Math.max(0, likelyMl);
  if (safe > 1000) {
    const count = Math.ceil(safe / 1000);
    return {
      id: 'several bottles',
      name: `${count} bottles`,
      capacityMl: count * 1000,
      bottleCount: count,
    };
  }
  const match = VESSEL_STEPS.find((step) => safe <= step.capacityMl) ?? VESSEL_STEPS[3];
  return { id: match.id, name: match.name, capacityMl: match.capacityMl };
}

export interface GlassProps {
  /** Likely water usage in milliliters. */
  likelyMl: number;
  /** High-end water estimate in milliliters (rendered as a faint band above likely). */
  highMl?: number;
  /** Optional explicit capacity override; defaults to the vessel ladder capacity. */
  capacityMl?: number;
  /** Incrementing counter or key; when it changes, a water drop animates into the vessel. */
  dropTrigger?: number;
  /** Visual state of the component. */
  state?: RippleObjectState;
  /** Width/height in pixels. */
  size?: number;
  /** Optional tap handler for "explanation only on tap". */
  onTap?: () => void;
}

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function formatMl(ml: number): string {
  if (ml === 0) return '0 mL';
  if (ml < 10) return `${ml.toFixed(1)} mL`;
  if (ml >= 1000) return `${(ml / 1000).toFixed(1)} L`;
  return `${Math.round(ml)} mL`;
}

function getStateLabel(state: RippleObjectState, likelyMl: number): string {
  switch (state) {
    case 'empty':
      return '0 mL';
    case 'loading':
      return 'Estimating…';
    case 'paused':
      return 'Paused';
    case 'error':
      return 'Site changed';
    case 'active':
    default:
      return formatMl(likelyMl);
  }
}

export const Glass: React.FC<GlassProps> = ({
  likelyMl,
  highMl,
  capacityMl,
  dropTrigger = 0,
  state = 'active',
  size = 112,
  onTap,
}) => {
  const clipId = useId();
  const prefersReducedMotion = useReducedMotion();

  const safeLikely = state === 'active' ? Math.max(0, likelyMl) : 0;
  const safeHigh = state === 'active' ? Math.max(safeLikely, highMl ?? safeLikely) : 0;

  const vessel = selectVessel(safeLikely);
  const effectiveCap = capacityMl ?? vessel.capacityMl;

  const likelyRatio = clamp01(safeLikely / effectiveCap);
  const highRatio = clamp01(safeHigh / effectiveCap);

  // Inner vessel liquid region: y from 30 (top) to 106 (bottom), height 76
  const innerTop = 30;
  const innerBottom = 106;
  const innerHeight = innerBottom - innerTop;

  const likelyHeight = likelyRatio * innerHeight;
  const likelyY = innerBottom - likelyHeight;

  const highHeight = highRatio * innerHeight;
  const highY = innerBottom - highHeight;

  const ariaDescription =
    state === 'active'
      ? safeHigh > safeLikely
        ? `Water: likely ${formatMl(safeLikely)}, could be ${formatMl(safeHigh)}, shown in a ${vessel.name}`
        : `Water: likely ${formatMl(safeLikely)}, shown in a ${vessel.name}`
      : `Water: ${getStateLabel(state, likelyMl)}`;

  const Wrapper = onTap ? 'button' : 'figure';

  // Vessel silhouette paths
  const isBottle = vessel.id === 'bottle' || vessel.id === 'several bottles';
  const isTeaspoon = vessel.id === 'teaspoon';

  const clipPathD = isBottle
    ? 'M45 20 L75 20 L75 34 L86 44 L86 106 Q86 110 82 110 L38 110 Q34 110 34 106 L34 44 L45 34 Z'
    : isTeaspoon
      ? 'M26 42 Q26 108 60 108 Q94 108 94 42 Z'
      : 'M32 26 L88 26 L81 106 Q80 110 76 110 L44 110 Q40 110 39 106 Z';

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
        <defs>
          <clipPath id={clipId}>
            <path d={clipPathD} />
          </clipPath>
        </defs>

        {/* Falling drop on reply completion (< 700ms) */}
        <AnimatePresence>
          {state === 'active' && dropTrigger > 0 && (
            <motion.path
              key={dropTrigger}
              d="M60 6 C60 6 66 14 66 18 C66 21.3 63.3 24 60 24 C56.7 24 54 21.3 54 18 C54 14 60 6 60 6 Z"
              fill="var(--ripple-water)"
              initial={prefersReducedMotion ? { opacity: 0 } : { y: -10, opacity: 0.95, scale: 0.9 }}
              animate={
                prefersReducedMotion
                  ? { opacity: [0, 1, 0] }
                  : { y: [0, 38], opacity: [0.95, 1, 0], scale: [0.9, 1, 0.7] }
              }
              transition={{ duration: prefersReducedMotion ? 0.18 : 0.62, ease: 'easeIn' }}
            />
          )}
        </AnimatePresence>

        {/* Liquid inside vessel */}
        <g clipPath={`url(#${clipId})`}>
          {state === 'active' && highHeight > likelyHeight && (
            <motion.rect
              x="20"
              width="80"
              fill="var(--ripple-water-band)"
              initial={false}
              animate={{ y: highY, height: Math.max(0, highHeight - likelyHeight + 2) }}
              transition={{ duration: prefersReducedMotion ? 0.18 : 0.5, ease: 'easeOut' }}
            />
          )}

          {state === 'active' && likelyHeight > 0 && (
            <motion.rect
              x="20"
              width="80"
              fill="var(--ripple-water)"
              initial={false}
              animate={{ y: likelyY, height: likelyHeight + 6 }}
              transition={{ duration: prefersReducedMotion ? 0.18 : 0.5, ease: 'easeOut' }}
            />
          )}

          {state === 'loading' && (
            <motion.rect
              x="20"
              y="76"
              width="80"
              height="36"
              fill="var(--ripple-water-band)"
              animate={{ opacity: [0.35, 0.75, 0.35] }}
              transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
            />
          )}
        </g>

        {/* Vessel silhouette */}
        {isBottle ? (
          <path
            d="M44 18 L76 18 L76 34 L88 44 L88 106 Q88 112 82 112 L38 112 Q32 112 32 106 L32 44 L44 34 Z"
            stroke="var(--ripple-ink)"
            strokeWidth="3"
            strokeLinejoin="round"
            strokeDasharray={state === 'paused' || state === 'error' ? '5 4' : undefined}
            opacity={state === 'paused' ? 0.55 : 1}
          />
        ) : isTeaspoon ? (
          <path
            d="M24 40 Q24 110 60 110 Q96 110 96 40 Z"
            stroke="var(--ripple-ink)"
            strokeWidth="3"
            strokeLinejoin="round"
            strokeDasharray={state === 'paused' || state === 'error' ? '5 4' : undefined}
            opacity={state === 'paused' ? 0.55 : 1}
          />
        ) : (
          <>
            <path
              d="M30 24 L90 24 L82.5 106.5 Q81.8 112 76 112 L44 112 Q38.2 112 37.5 106.5 Z"
              stroke="var(--ripple-ink)"
              strokeWidth="3"
              strokeLinejoin="round"
              strokeDasharray={state === 'paused' || state === 'error' ? '5 4' : undefined}
              opacity={state === 'paused' ? 0.55 : 1}
            />
            <ellipse
              cx="60"
              cy="24"
              rx="30"
              ry="3.5"
              stroke="var(--ripple-ink)"
              strokeWidth="2"
              opacity={state === 'paused' ? 0.45 : 0.7}
            />
          </>
        )}

        {/* Bottle count badge when > 1 L */}
        {state === 'active' && vessel.bottleCount && vessel.bottleCount > 1 && (
          <text
            x="96"
            y="34"
            fill="var(--ripple-ink)"
            fontSize="14"
            fontWeight="700"
            fontFamily="var(--ripple-font-display)"
          >
            ×{vessel.bottleCount}
          </text>
        )}
      </svg>

      <div style={{ textAlign: 'center', lineHeight: 1.2 }}>
        <div
          className="ripple-display"
          style={{ fontSize: 22, fontWeight: 700, color: 'var(--ripple-ink)' }}
        >
          {getStateLabel(state, likelyMl)}
        </div>
        <div style={{ fontSize: 13, color: 'var(--ripple-ink-muted)', marginTop: 2 }}>
          Water · {vessel.name}
        </div>
      </div>
    </Wrapper>
  );
};
