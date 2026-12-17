import type { Db, GeoPoint } from './types';

export const ZONE_SIZES = [400, 800, 1500] as const;
export type ZoneSize = (typeof ZONE_SIZES)[number];

export interface PrivacyZone {
  id: number;
  center: GeoPoint;
  shiftedCenter: GeoPoint;
  radiusMeters: ZoneSize;
  name: string | null;
}

interface ZoneRow {
  id: number;
  latitude: number;
  longitude: number;
  shiftedLatitude: number;
  shiftedLongitude: number;
  radiusMeters: ZoneSize;
  name: string | null;
}

export async function listPrivacyZones(db: Db): Promise<PrivacyZone[]> {
  const rows = await db.getAllAsync<ZoneRow>(
    `SELECT id, latitude, longitude, shifted_latitude AS shiftedLatitude,
       shifted_longitude AS shiftedLongitude, radius_m AS radiusMeters, name
     FROM privacy_zones ORDER BY created_at`,
    [],
  );
  return rows.map((row) => ({
    id: row.id,
    center: { latitude: row.latitude, longitude: row.longitude },
    shiftedCenter: { latitude: row.shiftedLatitude, longitude: row.shiftedLongitude },
    radiusMeters: row.radiusMeters,
    name: row.name,
  }));
}

export async function addPrivacyZone(
  db: Db,
  zone: Omit<PrivacyZone, 'id'>,
  now: number,
): Promise<void> {
  const { center, shiftedCenter, radiusMeters, name } = zone;
  await db.runAsync(
    `INSERT INTO privacy_zones (latitude, longitude, shifted_latitude, shifted_longitude, radius_m, name, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      center.latitude,
      center.longitude,
      shiftedCenter.latitude,
      shiftedCenter.longitude,
      radiusMeters,
      name,
      now,
    ],
  );
}

export async function deletePrivacyZone(db: Db, id: number): Promise<void> {
  await db.runAsync('DELETE FROM privacy_zones WHERE id = ?', [id]);
}
