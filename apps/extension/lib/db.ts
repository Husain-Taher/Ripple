import Dexie, { type Table } from 'dexie';
import type { Footprint } from '@ripple/schema';

export interface SettingRecord {
  key: string;
  value: unknown;
}

export interface SiteHealthRecord {
  provider: string;
  healthy: boolean;
  updatedAt: number;
}

class RippleDB extends Dexie {
  events!: Table<Footprint, string>;
  settings!: Table<SettingRecord, string>;
  siteHealth!: Table<SiteHealthRecord, string>;

  constructor() {
    super('ripple');
    this.version(1).stores({
      events: 'id, time, provider',
      settings: 'key',
      siteHealth: 'provider',
    });
  }
}

export const db = new RippleDB();

export async function getSetting<T>(key: string, fallback: T): Promise<T> {
  const row = await db.settings.get(key);
  return row ? (row.value as T) : fallback;
}

export async function setSetting<T>(key: string, value: T): Promise<void> {
  await db.settings.put({ key, value });
}

export function startOfTodayMs(): number {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

export async function getTodayEvents(): Promise<Footprint[]> {
  return db.events.where('time').aboveOrEqual(startOfTodayMs()).toArray();
}

export async function exportEventsToCsv(): Promise<string> {
  const rows = await db.events.orderBy('time').toArray();
  const header = [
    'id',
    'time_iso',
    'provider',
    'model',
    'size',
    'chars_in',
    'chars_out',
    'energy_wh_low',
    'energy_wh_likely',
    'energy_wh_high',
    'water_ml_low',
    'water_ml_likely',
    'water_ml_high',
    'carbon_g_low',
    'carbon_g_likely',
    'carbon_g_high',
    'basis',
    'factor_version',
  ].join(',');

  const lines = rows.map((r) =>
    [
      JSON.stringify(r.id),
      new Date(r.time).toISOString(),
      r.provider,
      JSON.stringify(r.model),
      r.size,
      r.charsIn,
      r.charsOut,
      r.energyWh.low,
      r.energyWh.likely,
      r.energyWh.high,
      r.waterMl.low,
      r.waterMl.likely,
      r.waterMl.high,
      r.carbonG.low,
      r.carbonG.likely,
      r.carbonG.high,
      r.basis,
      r.factorVersion,
    ].join(','),
  );

  return [header, ...lines].join('\n');
}

export async function deleteAllData(): Promise<void> {
  await db.transaction('rw', db.events, db.settings, db.siteHealth, async () => {
    await db.events.clear();
    await db.settings.clear();
    await db.siteHealth.clear();
  });
}
