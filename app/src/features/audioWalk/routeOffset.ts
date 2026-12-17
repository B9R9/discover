import type { GeoPoint } from '@/db/types';
import { toMeters } from '@/lib/geo';

export type LonLat = readonly [number, number];

export interface RoutePosition {
  // Meters from the start of the route, along it, to the closest point.
  offset: number;
  // Meters between the point and the route.
  away: number;
}

const point = ([longitude, latitude]: LonLat): GeoPoint => ({ latitude, longitude });

// Where a point falls along the route: clips are ordered by it (spec balades-audio, "Ordre et emplacement"), and the
// listener's progress is read from it. Pieces count one after the other; the gaps between them are not walked.
export function routePosition(pieces: readonly (readonly LonLat[])[], at: GeoPoint): RoutePosition {
  let walked = 0;
  let best: RoutePosition = { offset: 0, away: Infinity };
  for (const piece of pieces) {
    for (let i = 1; i < piece.length; i++) {
      const a = toMeters(at, point(piece[i - 1]!));
      const b = toMeters(at, point(piece[i]!));
      const [dx, dy] = [b.x - a.x, b.y - a.y];
      const length = Math.hypot(dx, dy);
      // Projection of the point (the origin here) on the segment, clamped to its ends.
      const t =
        length === 0 ? 0 : Math.min(1, Math.max(0, -(a.x * dx + a.y * dy) / (length * length)));
      const away = Math.hypot(a.x + t * dx, a.y + t * dy);
      if (away < best.away) best = { offset: walked + t * length, away };
      walked += length;
    }
  }
  return best;
}
