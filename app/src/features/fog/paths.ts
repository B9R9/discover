import type { GeoPoint } from '@/db/types';
import type { PathPoint } from '@/db/walkedPaths';

import { distanceMeters, toMeters } from '@/lib/geo';

// Above this gap, two points are not one walk (tracking paused, GPS lost): never reveal the straight line between them.
export const MAX_GAP_METERS = 200;
// Speeds between two recorded points, in km/h. Up to a fast walk the lantern shines in full; up to a bike it
// shines less (a ride must not light up the whole city); above, it is a tram, a bus or a car: nothing is revealed.
const WALK_MAX_KMH = 7;
const RIDE_MAX_KMH = 25;
export const SIMPLIFY_TOLERANCE_METERS = 5;

export type Pace = 'walk' | 'ride';

export interface WalkRun {
  pace: Pace;
  points: PathPoint[];
}

type Link = Pace | 'transport' | 'gap';

function linkBetween(a: PathPoint, b: PathPoint): Link {
  const meters = distanceMeters(a, b);
  if (meters > MAX_GAP_METERS) return 'gap';
  const seconds = (b.recordedAt - a.recordedAt) / 1000;
  // Same instant (both trackers at once) or clock going back: no speed to read, count it as walking.
  const kmh = seconds > 0 ? (meters / seconds) * 3.6 : 0;
  if (kmh <= WALK_MAX_KMH) return 'walk';
  return kmh <= RIDE_MAX_KMH ? 'ride' : 'transport';
}

// Cuts the recorded points into runs of one pace. A point reached only by transport links is dropped, so a tram
// line never shows up as a string of lit dots; a point alone between two gaps stays, as a run of one.
export function walkRuns(points: readonly PathPoint[]): WalkRun[] {
  const runs: WalkRun[] = [];
  let current: WalkRun | null = null;
  let before: Link = 'gap';
  points.forEach((point, i) => {
    const next = points[i + 1];
    const after: Link = next ? linkBetween(point, next) : 'gap';
    // The run that reached this point ends here, or goes on if the pace does not change.
    current?.points.push(point);
    if (after === 'walk' || after === 'ride') {
      if (current?.pace !== after) {
        current = { pace: after, points: [point] };
        runs.push(current);
      }
    } else {
      if (before === 'gap' && after === 'gap') runs.push({ pace: 'walk', points: [point] });
      current = null;
    }
    before = after;
  });
  return runs;
}

// Douglas-Peucker: drops points that deviate less than the tolerance, so long walks stay cheap to draw.
export function simplify<T extends GeoPoint>(
  points: readonly T[],
  tolerance = SIMPLIFY_TOLERANCE_METERS,
): T[] {
  if (points.length < 3) return [...points];
  const keep = new Uint8Array(points.length);
  keep[0] = 1;
  keep[points.length - 1] = 1;
  const ranges: [number, number][] = [[0, points.length - 1]];
  for (let range = ranges.pop(); range; range = ranges.pop()) {
    const [first, last] = range;
    const [start, end] = [points[first], points[last]];
    if (!start || !end) continue;
    let farthest = 0;
    let farthestIndex = 0;
    for (let i = first + 1; i < last; i++) {
      const point = points[i];
      if (!point) continue;
      const distance = distanceToSegment(point, start, end);
      if (distance > farthest) {
        farthest = distance;
        farthestIndex = i;
      }
    }
    if (farthest > tolerance) {
      keep[farthestIndex] = 1;
      ranges.push([first, farthestIndex], [farthestIndex, last]);
    }
  }
  return points.filter((_, i) => keep[i] === 1);
}

function distanceToSegment(point: GeoPoint, a: GeoPoint, b: GeoPoint): number {
  const p = toMeters(a, point);
  const end = toMeters(a, b);
  const lengthSquared = end.x * end.x + end.y * end.y;
  const ratio =
    lengthSquared === 0 ? 0 : Math.max(0, Math.min(1, (p.x * end.x + p.y * end.y) / lengthSquared));
  return Math.hypot(p.x - ratio * end.x, p.y - ratio * end.y);
}
