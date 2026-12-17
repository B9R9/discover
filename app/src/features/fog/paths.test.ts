import type { PathPoint } from '@/db/walkedPaths';

import { walkRuns } from './paths';

const METERS_PER_DEGREE = 111_320;

// Points along a meridian: [meters from the start, seconds from the start].
function path(...steps: [number, number][]): PathPoint[] {
  return steps.map(([meters, seconds]) => ({
    latitude: 60.17 + meters / METERS_PER_DEGREE,
    longitude: 24.94,
    recordedAt: seconds * 1000,
  }));
}

const shape = (runs: ReturnType<typeof walkRuns>) => runs.map((r) => [r.pace, r.points.length]);

test('a walk is one run', () => {
  expect(shape(walkRuns(path([0, 0], [20, 15], [40, 30])))).toEqual([['walk', 3]]);
});

test('a tram ride between two walks is dropped, the stops stay', () => {
  const points = path([0, 0], [20, 15], [120, 20], [220, 25], [240, 40]);
  expect(shape(walkRuns(points))).toEqual([
    ['walk', 2],
    ['walk', 2],
  ]);
});

test('a ride after a walk starts its own run from the shared point', () => {
  const points = path([0, 0], [20, 15], [40, 20], [60, 25]);
  expect(shape(walkRuns(points))).toEqual([
    ['walk', 2],
    ['ride', 3],
  ]);
});

test('a lone point between two gaps keeps its circle, one only seen from a tram does not', () => {
  expect(shape(walkRuns(path([0, 0], [500, 600], [1000, 1200])))).toEqual([
    ['walk', 1],
    ['walk', 1],
    ['walk', 1],
  ]);
  expect(shape(walkRuns(path([0, 0], [100, 5], [200, 10])))).toEqual([]);
});
