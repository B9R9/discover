import type { Db } from '@/db/types';
import type { CityId } from '@/features/city/cities';
import { fetchWithTimeout } from '@/lib/fetchWithTimeout';

export interface CityPackRecord<T = unknown> {
  cityId: string;
  etag: string;
  payload: T;
  updatedAt: number;
}

export async function readCachedCityPack<T = unknown>(
  db: Db,
  cityId: CityId | string,
): Promise<CityPackRecord<T> | null> {
  const row = await db.getFirstAsync<{
    city_id: string;
    etag: string;
    payload_json: string;
    updated_at: number;
  }>('SELECT city_id, etag, payload_json, updated_at FROM city_packs WHERE city_id = ?', [cityId]);
  if (!row) return null;
  try {
    return {
      cityId: row.city_id,
      etag: row.etag,
      payload: JSON.parse(row.payload_json) as T,
      updatedAt: row.updated_at,
    };
  } catch {
    return null;
  }
}

export async function saveCityPack<T = unknown>(
  db: Db,
  cityId: CityId | string,
  etag: string,
  payload: T,
  nowMs: number = Date.now(),
): Promise<void> {
  await db.runAsync(
    `INSERT INTO city_packs (city_id, etag, payload_json, updated_at)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(city_id) DO UPDATE SET
       etag = excluded.etag,
       payload_json = excluded.payload_json,
       updated_at = excluded.updated_at`,
    [cityId, etag, JSON.stringify(payload), nowMs],
  );
}

// Fetches `/cities/:cityId/bundle` only when changed (304 keeps local SQLite cache untouched).
export async function syncCityPack<T = unknown>(
  db: Db,
  cityId: CityId | string,
  baseUrl: string | undefined = process.env.EXPO_PUBLIC_API_URL,
  fetchFn: typeof fetch = fetch,
  isValid: (payload: T) => boolean = () => true,
): Promise<{ status: 'updated' | 'unchanged' | 'offline'; pack: CityPackRecord<T> | null }> {
  const cached = await readCachedCityPack<T>(db, cityId);
  if (!baseUrl) return { status: 'offline', pack: cached };

  try {
    const res = await fetchWithTimeout(
      `${baseUrl}/cities/${encodeURIComponent(cityId)}/bundle`,
      {
        method: 'GET',
        headers: cached?.etag ? { 'if-none-match': cached.etag } : {},
      },
      fetchFn,
    );
    if (res.status === 304) return { status: 'unchanged', pack: cached };
    if (!res.ok) return { status: 'offline', pack: cached };
    const parsed = JSON.parse(res.text) as { etag?: string; data?: T };
    const etag = typeof parsed.etag === 'string' ? parsed.etag : '';
    const payload = (parsed.data ?? parsed) as T;
    if (!isValid(payload)) return { status: 'offline', pack: cached };
    await saveCityPack(db, cityId, etag, payload);
    return { status: 'updated', pack: await readCachedCityPack<T>(db, cityId) };
  } catch {
    return { status: 'offline', pack: cached };
  }
}
