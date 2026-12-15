import type { PlaceId } from '@discover/shared';

import type { Db, GeoPoint } from './types';

// A gallery photo seldom says how precise its position was; the photos table needs a number.
export const UNKNOWN_ACCURACY = -1;

export interface ImportedDiscovery {
  placeId: PlaceId;
  assetId: string;
  uri: string;
  position: GeoPoint;
  accuracy: number | null;
  takenAt: number;
}

export async function listImportedAssetIds(db: Db): Promise<Set<string>> {
  const rows = await db.getAllAsync<{ assetId: string }>(
    'SELECT asset_id AS assetId FROM photos WHERE asset_id IS NOT NULL',
    [],
  );
  return new Set(rows.map((row) => row.assetId));
}

async function insertOne(db: Db, found: ImportedDiscovery): Promise<void> {
  const { placeId, assetId, uri, position, accuracy, takenAt } = found;
  const photo = await db.runAsync(
    `INSERT INTO photos (uri, latitude, longitude, accuracy, taken_at, source, asset_id)
     VALUES (?, ?, ?, ?, ?, 'gallery', ?)`,
    [uri, position.latitude, position.longitude, accuracy ?? UNKNOWN_ACCURACY, takenAt, assetId],
  );
  // The trip is the one running when the photo was taken, not the one running now. No path: nothing was recorded.
  await db.runAsync(
    `INSERT INTO discovered_places (place_id, discovered_at, path, photo_id, trip_id)
     VALUES (?, ?, '[]', ?, (
       SELECT id FROM trips WHERE started_at <= ? AND (ended_at IS NULL OR ended_at >= ?)
       ORDER BY started_at DESC LIMIT 1))`,
    [placeId, takenAt, photo.lastInsertRowId, takenAt, takenAt],
  );
}

// All or nothing (spec import-galerie, rule 2): a batch the user ticked is discovered as a whole.
export async function recordImportedDiscoveries(
  db: Db,
  discoveries: readonly ImportedDiscovery[],
): Promise<void> {
  await db.execAsync('BEGIN');
  try {
    for (const found of discoveries) await insertOne(db, found);
    await db.execAsync('COMMIT');
  } catch (error) {
    await db.execAsync('ROLLBACK');
    throw error;
  }
}
