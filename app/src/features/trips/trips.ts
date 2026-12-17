import { addActiveTrip, endTrip, getActiveTrip, listTripDiscoveries, type Trip } from '@/db/trips';
import type { Db } from '@/db/types';
import { listPathPoints } from '@/db/walkedPaths';

import { cleanTripName, defaultTripName } from './tripName';
import { pathLength } from './tripStats';

// Above this, stopping offers to end the trip at its last place: a trip forgotten for days stays honest.
const LAST_PLACE_OFFER_MS = 24 * 60 * 60 * 1000;
// Started by mistake: stopping it offers to erase it instead.
const MISTAKE_MS = 2 * 60 * 1000;

function deviceTimeZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone ?? 'UTC';
}

export async function startTrip(db: Db, rawName: string, now: number): Promise<Trip> {
  const startedTz = deviceTimeZone();
  const name = cleanTripName(rawName) || defaultTripName(now, startedTz);
  const trip = { id: `trip:${now}`, name, startedAt: now, startedTz };
  await addActiveTrip(db, trip);
  return { ...trip, status: 'active', endedAt: null };
}

export interface TripSummary {
  trip: Trip;
  places: number;
  lastPlaceAt: number | null;
  meters: number;
  holes: boolean;
  // Up to `at` for the active trip.
  durationMs: number;
  // When these figures were read.
  at: number;
}

export async function summarizeTrip(db: Db, trip: Trip, now: number): Promise<TripSummary> {
  const end = trip.endedAt ?? now;
  const places = await listTripDiscoveries(db, trip.id);
  const points = await listPathPoints(db, trip.startedAt, end);
  const { meters, holes } = pathLength(points);
  return {
    trip,
    places: places.length,
    lastPlaceAt: places.at(-1)?.discoveredAt ?? null,
    meters,
    holes,
    durationMs: end - trip.startedAt,
    at: now,
  };
}

export type StopChoice =
  { kind: 'mistake' } | { kind: 'now' } | { kind: 'nowOrLastPlace'; lastPlaceAt: number };

// What the stop sheet offers (spec 3.4).
export function stopChoice(summary: TripSummary): StopChoice {
  const { at, places, trip, lastPlaceAt: last } = summary;
  if (places === 0 && at - trip.startedAt < MISTAKE_MS) return { kind: 'mistake' };
  return last !== null && at - last > LAST_PLACE_OFFER_MS
    ? { kind: 'nowOrLastPlace', lastPlaceAt: last }
    : { kind: 'now' };
}

export async function stopTrip(db: Db, at: 'now' | 'lastPlace', now: number): Promise<Trip | null> {
  const trip = await getActiveTrip(db);
  if (!trip) return null;
  const summary = await summarizeTrip(db, trip, now);
  const lastPlace = at === 'lastPlace' ? summary.lastPlaceAt : null;
  const endedAt = lastPlace ?? now;
  await endTrip(db, trip.id, endedAt, lastPlace === null ? 'manual' : 'manual_last_place');
  return { ...trip, status: 'ended', endedAt };
}
