import { createHash } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';

export interface CityPackPayload {
  places: unknown[];
  moods: unknown[];
  walks: unknown[];
}

export function initializeCityPackStore(db: DatabaseSync): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS city_packs (
      city_id TEXT PRIMARY KEY,
      etag TEXT NOT NULL DEFAULT '',
      payload_json TEXT NOT NULL,
      updated_at INTEGER NOT NULL
    )
  `);
}

export function saveCityPack(
  db: DatabaseSync,
  cityId: string,
  payload: CityPackPayload,
  updatedAt: number,
): string {
  const payloadJson = JSON.stringify(payload);
  const etag = createHash('sha256').update(payloadJson).digest('hex');
  db.prepare(
    `
    INSERT INTO city_packs (city_id, etag, payload_json, updated_at)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(city_id) DO UPDATE SET
      etag = excluded.etag,
      payload_json = excluded.payload_json,
      updated_at = excluded.updated_at
  `,
  ).run(cityId, etag, payloadJson, updatedAt);
  return etag;
}
