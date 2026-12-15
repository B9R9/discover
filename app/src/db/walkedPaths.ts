import type { Db, GeoPoint } from './types';

export interface PathPoint extends GeoPoint {
  recordedAt: number;
}

export async function addPathPoint(db: Db, point: PathPoint): Promise<void> {
  await db.runAsync(
    'INSERT INTO walked_paths (latitude, longitude, recorded_at) VALUES (?, ?, ?)',
    [point.latitude, point.longitude, point.recordedAt],
  );
}

export function listPathPoints(
  db: Db,
  since = 0,
  until = Number.MAX_SAFE_INTEGER,
): Promise<PathPoint[]> {
  return db.getAllAsync<PathPoint>(
    'SELECT latitude, longitude, recorded_at AS recordedAt FROM walked_paths WHERE recorded_at BETWEEN ? AND ? ORDER BY recorded_at',
    [since, until],
  );
}

export function getLastPathPoint(db: Db): Promise<PathPoint | null> {
  return db.getFirstAsync<PathPoint>(
    'SELECT latitude, longitude, recorded_at AS recordedAt FROM walked_paths ORDER BY recorded_at DESC LIMIT 1',
    [],
  );
}
