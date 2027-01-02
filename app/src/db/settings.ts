import type { DetourEvent } from '@discover/shared';

import { NO_FILTER, type MapFilter } from '@/features/filters/mapFilter';
import { DEFAULT_LANTERN_RANGE, type LanternRange } from '@/features/fog/lanternRange';
import type { CityId } from '@/features/city/cities';
import type { MapStyleKind } from '@/features/map/mapStyle';
import type { Language } from '@/lib/i18n/language';

import type { Db } from './types';

export interface Settings {
  nordic: boolean;
  city: CityId;
  deletedCityPacks: CityId[];
  savedPlaces: string[];
  hostDemo: string[] | null;
  hostDemoParis: string[] | null;
  hostDemoPorvoo: string[] | null;
  hostDemoTurku: string[] | null;
  hostDemoTampere: string[] | null;
  hostDemoRovaniemi: string[] | null;
  hostDemoFiskars: string[] | null;
  hostDemoBillnas: string[] | null;
  hostDemoMathildedal: string[] | null;
  hostDemoBlancMesnil: string[] | null;
  hostDemoBordeaux: string[] | null;
  hostDemoNewYork: string[] | null;
  // Last programme read from our API, for the days without data. null before the first one.
  cityEvents: DetourEvent[] | null;
  onboardingDone: boolean;
  backgroundTracking: boolean;
  mapStyle: MapStyleKind;
  lanternRange: LanternRange;
  // Kept between launches (spec filtres-carte, R16).
  mapFilter: MapFilter;
  // Chosen language (overrides phone locale). null = follow phone locale.
  language: Language | null;
}

type SettingKey = keyof Settings;

const DEFAULTS: Settings = {
  nordic: true,
  city: 'helsinki',
  deletedCityPacks: [],
  savedPlaces: [],
  hostDemo: null,
  hostDemoParis: null,
  hostDemoPorvoo: null,
  hostDemoTurku: null,
  hostDemoTampere: null,
  hostDemoRovaniemi: null,
  hostDemoFiskars: null,
  hostDemoBillnas: null,
  hostDemoMathildedal: null,
  hostDemoBlancMesnil: null,
  hostDemoBordeaux: null,
  hostDemoNewYork: null,
  cityEvents: null,
  onboardingDone: false,
  backgroundTracking: true,
  mapStyle: 'carnet',
  lanternRange: DEFAULT_LANTERN_RANGE,
  mapFilter: NO_FILTER,
  language: null,
};

export async function getSetting<K extends SettingKey>(db: Db, key: K): Promise<Settings[K]> {
  const row = await db.getFirstAsync<{ value: string }>(
    'SELECT value FROM settings WHERE key = ?',
    [key],
  );
  // We wrote this JSON ourselves in setSetting, so its shape is trusted.
  return row ? (JSON.parse(row.value) as Settings[K]) : DEFAULTS[key];
}

export async function setSetting<K extends SettingKey>(
  db: Db,
  key: K,
  value: Settings[K],
): Promise<void> {
  await db.runAsync(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
    [key, JSON.stringify(value)],
  );
}
