import type { GeoPoint } from '@/db/types';
import { distanceMeters } from '@/lib/geo';

export const MATCH_METERS = 75;
const ALTERNATIVE_METERS = 150;
const MAX_ALTERNATIVES = 2;

export interface MatchablePlace {
  id: string;
  position: GeoPoint;
}

export interface PlaceMatch {
  placeId: string | null;
  alternatives: string[];
}

// Rule 10: the nearest place within 75 m, plus up to two others within 150 m as "Ou bien".
export function matchPlace(center: GeoPoint, places: readonly MatchablePlace[]): PlaceMatch {
  const near = places
    .map((place) => ({ id: place.id, distance: distanceMeters(center, place.position) }))
    .filter(({ distance }) => distance <= ALTERNATIVE_METERS)
    .sort((a, b) => a.distance - b.distance);
  const best = near[0];
  if (!best || best.distance > MATCH_METERS) {
    return { placeId: null, alternatives: near.slice(0, MAX_ALTERNATIVES).map(({ id }) => id) };
  }
  return {
    placeId: best.id,
    alternatives: near.slice(1, 1 + MAX_ALTERNATIVES).map(({ id }) => id),
  };
}
