import { formatTripDistance, formatTripDuration, pathLength } from './tripStats';

const at = (metersNorth: number, seconds: number) => ({
  latitude: 60 + metersNorth / 111_320,
  longitude: 24,
  recordedAt: seconds * 1000,
});

test('a long pause is a hole, a GPS jump is not counted', () => {
  expect(pathLength([at(0, 0), at(100, 60), at(200, 60 * 20)])).toEqual({
    meters: expect.closeTo(100, 0) as number,
    holes: true,
  });
  expect(Math.round(pathLength([at(0, 0), at(10_000, 10)]).meters)).toBe(0);
});

test('formats durations and distances the French way', () => {
  expect(formatTripDuration(45 * 60_000)).toBe('45 min');
  expect(formatTripDuration(200 * 60_000)).toBe('3 h 20');
  expect(formatTripDuration((3 * 24 + 4) * 3_600_000)).toBe('3 j 4 h');
  expect(formatTripDuration(-1)).toBeNull();
  expect(formatTripDistance(4200)).toBe('4,2 km');
  expect(formatTripDistance(34_400)).toBe('34 km');
});
