import type { GeoPoint } from '@/db/types';
import type { PathPoint } from '@/db/walkedPaths';
import { distanceMeters } from '@/lib/geo';

import { shareableRoute } from './shareRoute';

const START = { latitude: 60.16, longitude: 24.94 };
// ~11 m per 0.0001° of latitude, one point every 10 s: a walk at about 4 km/h.
function northWalk(steps: number): PathPoint[] {
  return Array.from({ length: steps }, (_, i) => ({
    latitude: START.latitude + i * 0.0001,
    longitude: START.longitude,
    recordedAt: i * 10_000,
  }));
}

const flat = (pieces: GeoPoint[][]) => pieces.flat();

test('shortens start and end by 300 to 600 m and keeps no time', () => {
  const route = shareableRoute(northWalk(300), [], () => 0);
  const points = flat(route);
  expect(distanceMeters(START, points[0]!)).toBeGreaterThanOrEqual(295);
  expect(distanceMeters(START, points[0]!)).toBeLessThan(320);
  expect(Object.keys(points[0]!).sort()).toEqual(['latitude', 'longitude']);
  // Straight line: simplified to its two ends.
  expect(route).toEqual([[points[0], points[1]]]);
});

test('cuts the route around a hidden circle, never drawing across it', () => {
  const home = { latitude: START.latitude + 0.015, longitude: START.longitude };
  const route = shareableRoute(northWalk(300), [{ center: home, radiusMeters: 400 }], () => 0);
  expect(route).toHaveLength(2);
  for (const point of flat(route)) expect(distanceMeters(point, home)).toBeGreaterThan(400);
});

test('a route shorter than both trims shares nothing', () => {
  expect(shareableRoute(northWalk(40), [], () => 0.5)).toEqual([]);
});
