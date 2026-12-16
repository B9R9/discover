import type { Trip } from '@/db/trips';

import { autoStopEnd, checkTrip, daytime, reminderTimes } from './tripRules';
import type { TripSummary } from './trips';

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const START = new Date(2026, 10, 2, 10, 0).getTime();

function summary(lastPlaceAt: number | null, startedAt = START): TripSummary {
  const trip: Trip = {
    id: 'trip:1',
    name: 'Laponie',
    status: 'active',
    startedAt,
    startedTz: 'Europe/Helsinki',
    endedAt: null,
  };
  return {
    trip,
    places: lastPlaceAt ? 1 : 0,
    lastPlaceAt,
    meters: 0,
    holes: false,
    durationMs: 0,
    at: 0,
  };
}

test('a reminder planned at night moves to 9 h', () => {
  expect(daytime(new Date(2026, 10, 5, 14, 30).getTime())).toBe(
    new Date(2026, 10, 5, 14, 30).getTime(),
  );
  expect(daytime(new Date(2026, 10, 5, 2, 0).getTime())).toBe(new Date(2026, 10, 5, 9).getTime());
  expect(daytime(new Date(2026, 10, 5, 22, 15).getTime())).toBe(new Date(2026, 10, 6, 9).getTime());
});

test('reminders come 3 and 7 days after the last place, or after the start', () => {
  const lastPlace = new Date(2026, 10, 3, 2, 0).getTime();
  expect(reminderTimes(summary(lastPlace))).toEqual([
    new Date(2026, 10, 6, 9).getTime(),
    new Date(2026, 10, 10, 9).getTime(),
  ]);
  expect(reminderTimes(summary(null))[0]).toBe(START + 3 * DAY);
});

test('a trip with a recent place goes on, one quiet for 3 days asks, one quiet for 14 stops', () => {
  const lastPlace = START + DAY;
  expect(checkTrip(summary(lastPlace), lastPlace + 2 * DAY)).toEqual({ kind: 'none' });
  expect(checkTrip(summary(lastPlace), lastPlace + 3 * DAY)).toEqual({ kind: 'remind', days: 4 });
  expect(checkTrip(summary(lastPlace), lastPlace + 14 * DAY)).toEqual({ kind: 'autoStop' });
});

test('a trip with places every day still stops after 90 days', () => {
  const now = START + 90 * DAY;
  expect(checkTrip(summary(now - HOUR), now)).toEqual({ kind: 'autoStop' });
});

test('an automatic stop ends at the last place, else the last point, else the start', () => {
  expect(autoStopEnd(summary(START + DAY), START + 2 * DAY)).toBe(START + DAY);
  expect(autoStopEnd(summary(null), START + 2 * DAY)).toBe(START + 2 * DAY);
  expect(autoStopEnd(summary(null), null)).toBe(START);
});
