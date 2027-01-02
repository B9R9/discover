import { mkdir, readFile, readdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

import { initializeCityPackStore, saveCityPack, type CityPackPayload } from './cityPackStore.ts';

const CITY_FILES = {
  helsinki: ['guide.json', 'moods.json'],
  paris: ['guideParis.json', 'moodsParis.json'],
  porvoo: ['guidePorvoo.json', 'moodsPorvoo.json'],
  turku: ['guideTurku.json', 'moodsTurku.json'],
  tampere: ['guideTampere.json', 'moodsTampere.json'],
  rovaniemi: ['guideRovaniemi.json', 'moodsRovaniemi.json'],
  fiskars: ['guideFiskars.json', 'moodsFiskars.json'],
  billnas: ['guideBillnas.json', 'moodsBillnas.json'],
  mathildedal: ['guideMathildedal.json', 'moodsMathildedal.json'],
  'blanc-mesnil': ['guideBlancMesnil.json', 'moodsBlancMesnil.json'],
  bordeaux: ['guideBordeaux.json', 'moodsBordeaux.json'],
  'new-york': ['guideNewYork.json', 'moodsNewYork.json'],
} as const;

export type CityId = keyof typeof CITY_FILES;
export const CITY_IDS = Object.keys(CITY_FILES) as CityId[];

const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const PLACES_DIR = resolve(ROOT, 'app/src/features/places');
const WALKS_DIR = resolve(ROOT, 'app/assets/walks');

interface WalkPackEntry {
  name: string;
  waypoints: [number, number][];
}

async function readJson(path: string): Promise<unknown> {
  return JSON.parse(await readFile(path, 'utf8')) as unknown;
}

function arrayValue(value: unknown, label: string): unknown[] {
  if (!Array.isArray(value)) throw new Error(`${label} must contain a JSON array`);
  return value;
}

function parseWalk(value: unknown, file: string): WalkPackEntry {
  if (typeof value !== 'object' || value === null) throw new Error(`${file}: invalid walk`);
  const { name, waypoints } = value as Record<string, unknown>;
  if (typeof name !== 'string' || !Array.isArray(waypoints) || waypoints.length < 2) {
    throw new Error(`${file}: a walk needs a name and at least two waypoints`);
  }
  const points = waypoints.map((point, index) => {
    if (!Array.isArray(point) || point.length !== 2) {
      throw new Error(`${file}: waypoint ${index} must be a [longitude, latitude] pair`);
    }
    const [longitude, latitude] = point;
    if (
      typeof longitude !== 'number' ||
      !Number.isFinite(longitude) ||
      typeof latitude !== 'number' ||
      !Number.isFinite(latitude)
    ) {
      throw new Error(`${file}: waypoint ${index} must contain finite numbers`);
    }
    return [longitude, latitude] as [number, number];
  });
  return { name, waypoints: points };
}

export async function loadCityPack(cityId: CityId): Promise<CityPackPayload> {
  const [guideFile, moodsFile] = CITY_FILES[cityId];
  const [placesValue, moodsValue, walkFiles] = await Promise.all([
    readJson(resolve(PLACES_DIR, guideFile)),
    readJson(resolve(PLACES_DIR, moodsFile)),
    readdir(WALKS_DIR),
  ]);
  const walks = await Promise.all(
    walkFiles
      .filter((file) => file.startsWith(`${cityId}-`) && file.endsWith('.json'))
      .sort()
      .map(async (file) => parseWalk(await readJson(resolve(WALKS_DIR, file)), file)),
  );
  return {
    places: arrayValue(placesValue, `${cityId} guide`),
    moods: arrayValue(moodsValue, `${cityId} moods`),
    walks,
  };
}

export async function loadAllCityPacks(): Promise<{ cityId: CityId; payload: CityPackPayload }[]> {
  return Promise.all(
    CITY_IDS.map(async (cityId) => ({ cityId, payload: await loadCityPack(cityId) })),
  );
}

async function main(): Promise<void> {
  const output = process.argv[2]
    ? resolve(process.argv[2])
    : fileURLToPath(new URL('../../data/city-packs.db', import.meta.url));
  const packs = await loadAllCityPacks();
  await mkdir(dirname(output), { recursive: true });
  const db = new DatabaseSync(output);
  try {
    initializeCityPackStore(db);
    db.exec('BEGIN');
    try {
      const updatedAt = Date.now();
      for (const { cityId, payload } of packs) saveCityPack(db, cityId, payload, updatedAt);
      db.exec('COMMIT');
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  } finally {
    db.close();
  }
  console.log(`Imported ${packs.length} city packs into ${output}`);
  for (const { cityId, payload } of packs) {
    console.log(
      `${cityId}: ${payload.places.length} places, ${payload.moods.length} moods, ${payload.walks.length} walks`,
    );
  }
}

const invokedPath = process.argv[1];
if (invokedPath && pathToFileURL(resolve(invokedPath)).href === import.meta.url) {
  await main();
}
