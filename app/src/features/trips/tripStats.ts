import type { GeoPoint } from '@/db/types';
import { distanceMeters } from '@/lib/geo';
import { t } from '@/lib/i18n/t';

interface TimedPoint extends GeoPoint {
  recordedAt: number;
}

// Spec R10: a pause longer than this is a hole, never counted nor drawn.
const HOLE_MS = 10 * 60 * 1000;
// Faster than a plane between two points: a GPS jump.
const MAX_KMH = 200;

export interface PathLength {
  meters: number;
  // True when the path has holes: the real distance is surely longer.
  holes: boolean;
}

export function pathLength(points: readonly TimedPoint[]): PathLength {
  let meters = 0;
  let holes = false;
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1], points[i]];
    if (!a || !b) continue;
    const ms = b.recordedAt - a.recordedAt;
    const step = distanceMeters(a, b);
    if (ms > HOLE_MS) {
      holes = true;
      continue;
    }
    if (ms > 0 && (step / ms) * 3600 > MAX_KMH) continue;
    meters += step;
  }
  return { meters, holes };
}

// « 45 min », « 3 h 20 », « 3 j 4 h »; null when the clock went back.
export function formatTripDuration(ms: number): string | null {
  if (ms < 0) return null;
  const minutes = Math.floor(ms / 60_000);
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h ${String(minutes % 60).padStart(2, '0')}`;
  return `${Math.floor(hours / 24)} j ${hours % 24} h`;
}

// « moins de 100 m », « 4,2 km », « 34 km ».
export function formatTripDistance(meters: number): string {
  if (meters < 100) return t('trips.distanceUnder');
  const km = meters / 1000;
  return km < 10 ? `${km.toFixed(1).replace('.', ',')} km` : `${Math.round(km)} km`;
}
