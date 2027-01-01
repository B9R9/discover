import type { SharedWalk } from '@discover/shared';

import type { GeoPoint } from '@/db/types';
import { routePosition } from '@/features/audioWalk/routeOffset';

// A detour of two or three minutes on foot.
export const ALONG_WALK_METERS = 200;

// The places a walker can reach without really leaving the walk.
export function placesAlongWalk<Place extends GeoPoint>(
  places: readonly Place[],
  walk: Pick<SharedWalk, 'pieces'>,
): Place[] {
  return places.filter((place) => routePosition(walk.pieces, place).away <= ALONG_WALK_METERS);
}
