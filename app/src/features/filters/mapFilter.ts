import type { Trip } from '@/db/trips';

// Spec filtres-carte, first part: trips and period. Days and colors come later.
export const NO_TRIP = 'none';
export const PERIODS = ['all', 'today', 'week', 'month'] as const;
export type Period = (typeof PERIODS)[number];

export interface MapFilter {
  // Trip ids, and NO_TRIP for the places found outside any trip. Empty: every place (spec R3).
  trips: string[];
  period: Period;
}

export const NO_FILTER: MapFilter = { trips: [], period: 'all' };

type TripPeriod = Pick<Trip, 'id' | 'startedAt' | 'endedAt'>;

export function isFiltering(filter: MapFilter): boolean {
  return filter.trips.length > 0 || filter.period !== 'all';
}

// Relative periods stay relative (spec R16): « 7 derniers jours » slides with the days.
export function periodStart(period: Period, now: number): number | null {
  const day = new Date(now);
  day.setHours(0, 0, 0, 0);
  switch (period) {
    case 'all':
      return null;
    case 'today':
      return day.getTime();
    case 'week':
      day.setDate(day.getDate() - 6);
      return day.getTime();
    case 'month':
      day.setDate(1);
      return day.getTime();
  }
}

// A deleted trip leaves the filter (spec R18); if none is left, every place shows again.
export function withExistingTrips(filter: MapFilter, trips: readonly TripPeriod[]): MapFilter {
  const ids = new Set(trips.map((trip) => trip.id));
  return { ...filter, trips: filter.trips.filter((id) => id === NO_TRIP || ids.has(id)) };
}

export interface FilterTest {
  discovery: (place: { tripId: string | null; discoveredAt: number }) => boolean;
  point: (recordedAt: number) => boolean;
  // Changes whenever the test would answer differently: the fog is redrawn then.
  key: string;
}

// Trips OR together, then AND the period (spec R2). A walked point belongs to the trip whose period holds it.
export function filterTest(
  filter: MapFilter,
  trips: readonly TripPeriod[],
  now: number,
): FilterTest {
  const from = periodStart(filter.period, now) ?? -Infinity;
  const chosen = new Set(filter.trips);
  const periods = trips.filter((trip) => chosen.has(trip.id));
  const inTrip = (at: number, trip: TripPeriod) =>
    at >= trip.startedAt && at <= (trip.endedAt ?? now);
  const anyTrip = filter.trips.length === 0;
  const outside = chosen.has(NO_TRIP);
  return {
    discovery: ({ tripId, discoveredAt }) =>
      discoveredAt >= from && (anyTrip || chosen.has(tripId ?? NO_TRIP)),
    point: (at) =>
      at >= from &&
      (anyTrip ||
        periods.some((trip) => inTrip(at, trip)) ||
        (outside && !trips.some((trip) => inTrip(at, trip)))),
    key: anyTrip && from === -Infinity ? '' : JSON.stringify([filter, from, trips]),
  };
}
