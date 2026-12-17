import type { TripSummary } from './trips';

const DAY = 24 * 60 * 60 * 1000;
// Spec voyage 3.6: reminders after 3 and 7 days without a new place, stop after 14, safety cap at 90.
export const REMINDER_DAYS = [3, 7] as const;
const AUTO_STOP_DAYS = 14;
const MAX_TRIP_DAYS = 90;
const FIRST_HOUR = 9;
const LAST_HOUR = 21;

// "Without a new place" counts from the last place, or from the start when there is none yet.
export function quietSince(summary: TripSummary): number {
  return summary.lastPlaceAt ?? summary.trip.startedAt;
}

// Reminders never wake anyone: a time at night moves to 9 h, local time on the phone.
export function daytime(at: number): number {
  const date = new Date(at);
  const hour = date.getHours();
  if (hour >= FIRST_HOUR && hour < LAST_HOUR) return at;
  if (hour >= LAST_HOUR) date.setDate(date.getDate() + 1);
  date.setHours(FIRST_HOUR, 0, 0, 0);
  return date.getTime();
}

export function reminderTimes(summary: TripSummary): number[] {
  const since = quietSince(summary);
  return REMINDER_DAYS.map((days) => daytime(since + days * DAY));
}

export type TripCheck = { kind: 'none' } | { kind: 'remind'; days: number } | { kind: 'autoStop' };

export function checkTrip(summary: TripSummary, now: number): TripCheck {
  const quiet = now - quietSince(summary);
  if (quiet >= AUTO_STOP_DAYS * DAY || now - summary.trip.startedAt >= MAX_TRIP_DAYS * DAY) {
    return { kind: 'autoStop' };
  }
  if (quiet >= REMINDER_DAYS[0] * DAY) {
    return { kind: 'remind', days: Math.floor((now - summary.trip.startedAt) / DAY) };
  }
  return { kind: 'none' };
}

// End of a trip that stopped on its own: its last place, else its last walked point, else its start.
export function autoStopEnd(summary: TripSummary, lastPointAt: number | null): number {
  return summary.lastPlaceAt ?? lastPointAt ?? summary.trip.startedAt;
}
