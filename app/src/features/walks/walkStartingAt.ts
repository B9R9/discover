import type { SharedWalk } from '@discover/shared';

import type { GeoPoint } from '@/db/types';
import { distanceMeters } from '@/lib/geo';

const SAME_SPOT_METERS = 60;

// The walk whose start is at this place, if any (the closest one when several are).
export function walkStartingAt(walks: readonly SharedWalk[], place: GeoPoint): SharedWalk | null {
  let best: SharedWalk | null = null;
  let bestMeters = SAME_SPOT_METERS;
  for (const walk of walks) {
    const start = walk.path[0];
    if (!start) continue;
    const meters = distanceMeters(place, { longitude: start[0], latitude: start[1] });
    if (meters <= bestMeters) {
      best = walk;
      bestMeters = meters;
    }
  }
  return best;
}
