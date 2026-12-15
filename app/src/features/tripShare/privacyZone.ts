import { addPrivacyZone, type ZoneSize } from '@/db/privacyZones';
import type { Db, GeoPoint } from '@/db/types';
import { fromMeters } from '@/lib/geo';

// Rule 11: the circle is moved by up to a third of its radius, so the center of a hole is not the home.
export function shiftCenter(center: GeoPoint, radius: number, random: () => number): GeoPoint {
  const distance = (radius / 3) * Math.sqrt(random());
  const angle = 2 * Math.PI * random();
  const [longitude, latitude] = fromMeters(
    center,
    distance * Math.cos(angle),
    distance * Math.sin(angle),
  );
  return { latitude, longitude };
}

export async function hideAround(
  db: Db,
  center: GeoPoint,
  radiusMeters: ZoneSize,
  name: string | null,
  now: number,
  random: () => number = Math.random,
): Promise<void> {
  const shiftedCenter = shiftCenter(center, radiusMeters, random);
  await addPrivacyZone(
    db,
    { center, shiftedCenter, radiusMeters, name: name?.trim() || null },
    now,
  );
}
