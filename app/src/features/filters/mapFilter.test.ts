import { filterTest, NO_FILTER, NO_TRIP, periodStart, withExistingTrips } from './mapFilter';

const DAY = 86_400_000;
const trips = [
  { id: 'trip:a', startedAt: 10 * DAY, endedAt: 12 * DAY },
  { id: 'trip:b', startedAt: 20 * DAY, endedAt: null },
];
const NOW = 25 * DAY;

test('no filter keeps everything, with an empty key', () => {
  const test = filterTest(NO_FILTER, trips, NOW);
  expect(test.discovery({ tripId: null, discoveredAt: 0 })).toBe(true);
  expect(test.point(0)).toBe(true);
  expect(test.key).toBe('');
});

test('trips are OR-ed, and « hors voyage » is a group of its own', () => {
  const test = filterTest({ trips: ['trip:a', NO_TRIP], period: 'all' }, trips, NOW);
  expect(test.discovery({ tripId: 'trip:a', discoveredAt: 11 * DAY })).toBe(true);
  expect(test.discovery({ tripId: null, discoveredAt: 5 * DAY })).toBe(true);
  expect(test.discovery({ tripId: 'trip:b', discoveredAt: 21 * DAY })).toBe(false);
  expect(test.point(11 * DAY)).toBe(true);
  expect(test.point(15 * DAY)).toBe(true);
  // The active trip runs up to now: its points are not « hors voyage ».
  expect(test.point(24 * DAY)).toBe(false);
});

test('the period is AND-ed with the trips', () => {
  const test = filterTest({ trips: ['trip:b'], period: 'week' }, trips, NOW);
  const weekStart = periodStart('week', NOW) ?? 0;
  expect(test.discovery({ tripId: 'trip:b', discoveredAt: weekStart + 1 })).toBe(true);
  expect(test.discovery({ tripId: 'trip:b', discoveredAt: weekStart - 1 })).toBe(false);
});

test('a deleted trip leaves the filter', () => {
  expect(withExistingTrips({ trips: ['trip:gone', NO_TRIP], period: 'all' }, trips).trips).toEqual([
    NO_TRIP,
  ]);
});
