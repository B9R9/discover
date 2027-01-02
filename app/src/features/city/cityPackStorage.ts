import { getSetting, setSetting } from '@/db/settings';
import type { Db } from '@/db/types';

import type { City, CityId } from './cities';
import { syncCityPack } from './cityPackSync';
import { isValidDestinationPack } from './destinationPack';

export async function isCityPackDeleted(db: Db, cityId: CityId): Promise<boolean> {
  return (await getSetting(db, 'deletedCityPacks')).includes(cityId);
}

export async function setCityPackDeleted(db: Db, cityId: CityId, deleted: boolean): Promise<void> {
  const current = await getSetting(db, 'deletedCityPacks');
  const next = deleted ? [...new Set([...current, cityId])] : current.filter((id) => id !== cityId);
  await setSetting(db, 'deletedCityPacks', next);
}

/** Deletes only the downloaded city pack and remembers not to sync it automatically. */
export async function deleteCityPack(db: Db, cityId: CityId): Promise<void> {
  await db.execAsync('BEGIN');
  try {
    await db.runAsync('DELETE FROM city_packs WHERE city_id = ?', [cityId]);
    await setCityPackDeleted(db, cityId, true);
    await db.execAsync('COMMIT');
  } catch (error) {
    await db.execAsync('ROLLBACK');
    throw error;
  }
}

/** Manual download: clears the deletion block only when a valid pack is available. */
export async function downloadCityPack(db: Db, city: City, fetchFn: typeof fetch = fetch) {
  const baseUrl = process.env.EXPO_PUBLIC_CITY_PACK_API_URL;
  if (!baseUrl) return { status: 'offline' as const, pack: null };
  const result = await syncCityPack<unknown>(db, city.id, baseUrl, fetchFn, (value) =>
    isValidDestinationPack(city, value),
  );
  if (result.pack) await setCityPackDeleted(db, city.id, false);
  return result;
}
