import { defineBackground } from 'wxt/sandbox';
import { browser } from 'wxt/browser';
import { Interaction } from '@ripple/schema';
import { estimate, total } from '@ripple/engine';
import { db, getSetting, getTodayEvents } from '../lib/db';

interface ExtensionMessage {
  type?: string;
  data?: unknown;
  provider?: string;
  healthy?: boolean;
}

async function getTodaySummary() {
  const rows = await getTodayEvents();
  const water = total(rows.map((r) => r.waterMl));
  const energy = total(rows.map((r) => r.energyWh));
  const carbon = total(rows.map((r) => r.carbonG));
  const paused = await getSetting<boolean>('paused', false);
  return { count: rows.length, water, energy, carbon, paused };
}

export default defineBackground(() => {
  browser.runtime.onMessage.addListener((rawMsg: unknown, sender: { id?: string }) => {
    if (sender.id !== browser.runtime.id) return;
    const msg = rawMsg as ExtensionMessage | null;

    if (msg?.type === 'interaction') {
      return (async () => {
        const paused = await getSetting<boolean>('paused', false);
        if (paused) return { saved: false, reason: 'paused' };

        const parsed = Interaction.safeParse(msg.data);
        if (!parsed.success) return { saved: false, reason: 'invalid' };

        await db.events.put(estimate(parsed.data));
        const summary = await getTodaySummary();
        return { saved: true, summary };
      })();
    }

    if (msg?.type === 'get_today_totals') {
      return getTodaySummary();
    }

    if (msg?.type === 'set_site_health' && typeof msg.provider === 'string') {
      return db.siteHealth.put({
        provider: msg.provider,
        healthy: Boolean(msg.healthy),
        updatedAt: Date.now(),
      });
    }
  });
});
