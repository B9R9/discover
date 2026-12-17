import type { GeoPoint } from '@/db/types';
import type { PathPoint } from '@/db/walkedPaths';

import { FogGrid } from './fogGrid';
import { DEFAULT_LANTERN_RANGE } from './lanternRange';
import { simplify, walkRuns, type Pace } from './paths';
import { capsule, circle, type Position, type Ring } from './shapes';

export const PLACE_RADIUS_METERS = 150;

const BAND_SIMPLIFY_RATIO = 4;

const PACE_FACTOR: Record<Pace, number> = { walk: 1, ride: 0.75 };

export function walkLines(points: readonly PathPoint[]): Position[][] {
  return walkRuns(points)
    .filter((run) => run.points.length > 1)
    .map((run) => simplify(run.points).map((point): Position => [point.longitude, point.latitude]));
}

export function walkShapes(points: readonly PathPoint[], range: number): Ring[] {
  const shapes: Ring[] = [];
  for (const run of walkRuns(points)) {
    const radius = range * PACE_FACTOR[run.pace];
    // The band edge moves by at most a quarter of its width, while far fewer overlapping shapes keep the tile
    // unions fast: 20 000 points with a 120 m band cost 5.3 s at a 5 m tolerance, 1.3 s at 30 m (30 m band: 1.5 s).
    const [first, ...rest] = simplify(run.points, radius / BAND_SIMPLIFY_RATIO);
    if (!first) continue;
    if (rest.length === 0) shapes.push(circle(first, radius));
    let previous = first;
    for (const point of rest) {
      shapes.push(capsule(previous, point, radius));
      previous = point;
    }
  }
  return shapes;
}

export function placeShapes(places: readonly GeoPoint[]): Ring[] {
  return places.map((place) => circle(place, PLACE_RADIUS_METERS));
}

export function buildFog(
  places: readonly GeoPoint[],
  walkedPoints: readonly PathPoint[],
  range: number = DEFAULT_LANTERN_RANGE,
): FogGrid {
  const grid = new FogGrid();
  grid.add([...placeShapes(places), ...walkShapes(walkedPoints, range)]);
  return grid;
}
