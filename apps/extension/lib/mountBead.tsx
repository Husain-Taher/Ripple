import React, { useEffect, useState } from 'react';
import ReactDOM from 'react-dom/client';
import type { ContentScriptContext } from 'wxt/client';
import { createShadowRootUi } from 'wxt/client';
import { browser } from 'wxt/browser';
import { watch, type SiteAdapter } from '@ripple/adapters';

interface BeadPosition {
  top: number;
  right: number;
}

function BeadWidget({
  provider,
  rippleKey,
  waterMl,
  healthy,
  paused,
  onHide,
}: {
  provider: string;
  rippleKey: number;
  waterMl: number;
  healthy: boolean;
  paused: boolean;
  onHide: () => void;
}) {
  const posKey = `ripple:bead:pos:${provider}`;
  const [pos, setPos] = useState<BeadPosition>({ top: 72, right: 20 });
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    browser.storage.local.get([posKey]).then((res) => {
      const saved = res[posKey] as BeadPosition | undefined;
      if (saved && typeof saved.top === 'number' && typeof saved.right === 'number') {
        setPos(saved);
      }
    });
  }, [posKey]);

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0) return;
    const startX = e.clientX;
    const startY = e.clientY;
    const startPos = { ...pos };
    let latestPos = startPos;
    let moved = false;

    const onMove = (ev: PointerEvent) => {
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      if (Math.abs(dx) > 4 || Math.abs(dy) > 4) moved = true;
      latestPos = {
        top: Math.max(12, Math.min(window.innerHeight - 64, startPos.top + dy)),
        right: Math.max(12, Math.min(window.innerWidth - 64, startPos.right - dx)),
      };
      setPos(latestPos);
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      if (moved) {
        browser.storage.local.set({ [posKey]: latestPos });
      } else {
        setExpanded((v) => !v);
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const label = !healthy
    ? `Ripple paused on ${provider}: this site changed`
    : paused
      ? 'Ripple is paused'
      : `Today: likely ${waterMl < 10 ? waterMl.toFixed(1) : Math.round(waterMl)} mL water`;

  return (
    <div
      style={{
        position: 'fixed',
        top: pos.top,
        right: pos.right,
        zIndex: 2147483640,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-end',
        gap: 6,
        fontFamily: 'system-ui, -apple-system, sans-serif',
      }}
    >
      <button
        type="button"
        aria-label={label}
        title={label}
        onPointerDown={handlePointerDown}
        style={{
          width: 40,
          height: 40,
          borderRadius: '999px',
          border: '1px solid rgba(16, 43, 63, 0.18)',
          background: '#F3F7F7',
          color: '#102B3F',
          boxShadow:
            rippleKey > 0
              ? '0 0 0 6px rgba(22, 119, 200, 0.22), 0 4px 12px rgba(16, 43, 63, 0.16)'
              : '0 4px 12px rgba(16, 43, 63, 0.14)',
          cursor: 'grab',
          display: 'grid',
          placeItems: 'center',
          transition: 'box-shadow 450ms ease-out',
        }}
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M12 3C12 3 18 10.5 18 14.5C18 17.8 15.3 20.5 12 20.5C8.7 20.5 6 17.8 6 14.5C6 10.5 12 3 12 3Z"
            fill={healthy && !paused ? '#1677C8' : '#9FB3BE'}
          />
        </svg>
      </button>

      {expanded && (
        <div
          role="status"
          style={{
            background: '#F3F7F7',
            color: '#102B3F',
            border: '1px solid rgba(16, 43, 63, 0.15)',
            borderRadius: 12,
            padding: '10px 12px',
            fontSize: 13,
            boxShadow: '0 8px 20px rgba(16, 43, 63, 0.16)',
            minWidth: 180,
          }}
        >
          <div style={{ fontWeight: 700, marginBottom: 4 }}>{label}</div>
          <button
            type="button"
            onClick={onHide}
            style={{
              background: 'transparent',
              border: 'none',
              padding: 0,
              color: '#4A6273',
              fontSize: 12,
              textDecoration: 'underline',
              cursor: 'pointer',
            }}
          >
            Hide on this site
          </button>
        </div>
      )}
    </div>
  );
}

export async function mountSiteBead(ctx: ContentScriptContext, adapter: SiteAdapter) {
  const hiddenKey = `ripple:bead:hidden:${adapter.provider}`;
  let rippleKey = 0;
  let waterMl = 0;
  let healthy = true;
  let paused = false;
  let hidden = false;

  const stored = await browser.storage.local.get([hiddenKey]);
  hidden = Boolean(stored[hiddenKey]);

  const initialTotals = (await browser.runtime
    .sendMessage({ type: 'get_today_totals' })
    .catch(() => null)) as { water?: { likely: number }; paused?: boolean } | null;

  if (initialTotals?.water) waterMl = initialTotals.water.likely;
  if (typeof initialTotals?.paused === 'boolean') paused = initialTotals.paused;

  let root: ReactDOM.Root | null = null;

  const renderBead = () => {
    if (!root) return;
    if (hidden) {
      root.render(null);
      return;
    }
    root.render(
      <BeadWidget
        provider={adapter.provider}
        rippleKey={rippleKey}
        waterMl={waterMl}
        healthy={healthy}
        paused={paused}
        onHide={() => {
          hidden = true;
          browser.storage.local.set({ [hiddenKey]: true });
          renderBead();
        }}
      />,
    );
  };

  const ui = await createShadowRootUi(ctx, {
    name: 'ripple-bead',
    position: 'inline',
    anchor: 'body',
    onMount(container) {
      const mountNode = document.createElement('div');
      container.append(mountNode);
      root = ReactDOM.createRoot(mountNode);
      renderBead();
      return root;
    },
    onRemove(mountedRoot) {
      mountedRoot?.unmount();
      root = null;
    },
  });

  ui.mount();

  const handle = watch(adapter, {
    onInteraction: async (interaction) => {
      const res = (await browser.runtime
        .sendMessage({ type: 'interaction', data: interaction })
        .catch(() => null)) as {
        saved?: boolean;
        summary?: { water?: { likely: number }; paused?: boolean };
      } | null;

      if (res?.saved) {
        rippleKey += 1;
        waterMl = res.summary?.water?.likely ?? waterMl;
        paused = Boolean(res.summary?.paused);
        renderBead();
      }
    },
    onHealthChange: (isHealthy) => {
      healthy = isHealthy;
      browser.runtime
        .sendMessage({
          type: 'set_site_health',
          provider: adapter.provider,
          healthy: isHealthy,
        })
        .catch(() => {});
      renderBead();
    },
  });

  ctx.onInvalidated(() => {
    handle.stop();
  });
}
