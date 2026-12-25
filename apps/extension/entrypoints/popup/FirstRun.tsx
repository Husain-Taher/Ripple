import React, { useEffect, useState } from 'react';
import { Glass } from '@ripple/ui';
import { browser } from 'wxt/browser';

const OPTIONAL_SITES = [
  { id: 'claude', label: 'Claude', origin: 'https://claude.ai/*' },
  { id: 'gemini', label: 'Gemini', origin: 'https://gemini.google.com/*' },
  { id: 'perplexity', label: 'Perplexity', origin: 'https://www.perplexity.ai/*' },
  { id: 'copilot', label: 'Copilot', origin: 'https://copilot.microsoft.com/*' },
] as const;

export function FirstRun({ onDone }: { onDone: () => void }) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [drops, setDrops] = useState(0);
  const [selected, setSelected] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (step === 1) {
      const t = setTimeout(() => setDrops(1), 120);
      return () => clearTimeout(t);
    }
  }, [step]);

  const requestSitesAndContinue = async () => {
    const origins = OPTIONAL_SITES.filter((s) => selected[s.id]).map((s) => s.origin);
    if (origins.length > 0 && browser.permissions?.request) {
      await browser.permissions.request({ origins }).catch(() => false);
    }
    setStep(3);
  };

  return (
    <main
      className="ripple-root"
      style={{ width: 360, padding: 20, boxSizing: 'border-box', minHeight: 280 }}
    >
      {step === 1 && (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
          <Glass likelyMl={0.9} highMl={12} dropTrigger={drops} size={104} />
          <p style={{ margin: 0, textAlign: 'center', fontSize: 15, lineHeight: 1.4 }}>
            Each AI reply uses a little water and power.
          </p>
          <button
            type="button"
            onClick={() => setStep(2)}
            style={{
              width: '100%',
              padding: '10px 14px',
              borderRadius: 10,
              border: 'none',
              background: 'var(--ripple-water)',
              color: 'var(--ripple-water-ink)',
              fontWeight: 700,
              fontSize: 14,
              cursor: 'pointer',
            }}
          >
            Next
          </button>
        </div>
      )}

      {step === 2 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h1 className="ripple-display" style={{ margin: 0, fontSize: 20 }}>
            Pick your AI tools
          </h1>
          <p style={{ margin: 0, fontSize: 13, color: 'var(--ripple-ink-muted)' }}>
            ChatGPT is ready. You can also turn on others when you want:
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {OPTIONAL_SITES.map((site) => (
              <label
                key={site.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '8px 10px',
                  borderRadius: 10,
                  border: '1px solid var(--ripple-border)',
                  background: 'var(--ripple-surface-elevated)',
                  cursor: 'pointer',
                  fontSize: 14,
                }}
              >
                <input
                  type="checkbox"
                  checked={Boolean(selected[site.id])}
                  onChange={(e) =>
                    setSelected((prev) => ({ ...prev, [site.id]: e.target.checked }))
                  }
                />
                <span>{site.label}</span>
              </label>
            ))}
          </div>
          <button
            type="button"
            onClick={requestSitesAndContinue}
            style={{
              width: '100%',
              padding: '10px 14px',
              borderRadius: 10,
              border: 'none',
              background: 'var(--ripple-water)',
              color: 'var(--ripple-water-ink)',
              fontWeight: 700,
              fontSize: 14,
              cursor: 'pointer',
            }}
          >
            Continue
          </button>
        </div>
      )}

      {step === 3 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <h1 className="ripple-display" style={{ margin: 0, fontSize: 20 }}>
            Private by design
          </h1>
          <p style={{ margin: 0, fontSize: 15, lineHeight: 1.5 }}>
            Your words stay on the page. We count length, not content.
          </p>
          <button
            type="button"
            onClick={onDone}
            style={{
              width: '100%',
              padding: '10px 14px',
              borderRadius: 10,
              border: 'none',
              background: 'var(--ripple-water)',
              color: 'var(--ripple-water-ink)',
              fontWeight: 700,
              fontSize: 14,
              cursor: 'pointer',
            }}
          >
            Start using Ripple
          </button>
        </div>
      )}
    </main>
  );
}
