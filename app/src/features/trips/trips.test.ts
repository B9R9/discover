import { addDiscovery } from '@/db/discoveries';
import { migrate } from '@/db/migrations';
import { addPhoto } from '@/db/photos';
import { openTestDb } from '@/db/testDb';
import {
  clearAutoStopNotice,
  deleteTrip,
  getActiveTrip,
  listTripDiscoveries,
  listTrips,
  resumeTrip,
} from '@/db/trips';
import type { Db } from '@/db/types';
import { addPathPoint, listPathPoints } from '@/db/walkedPaths';

import { startTrip, stopChoice, stopTrip, summarizeTrip } from './trips';
import { loadTrips } from './useTrips';

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

async function freshDb(): Promise<Db> {
  const db = openTestDb();
  await migrate(db);
  return db;
}

async function discover(db: Db, placeId: string, at: number): Promise<void> {
  const photoId = await addPhoto(db, {
    uri: 'file:///p.jpg',
    latitude: 60.17,
    longitude: 24.94,
    accuracy: 5,
    takenAt: at,
  });
  await addDiscovery(db, { placeId, discoveredAt: at, path: [], photoId });
}

test('a place found during a trip is filed in it, one found before is not', async () => {
  const db = await freshDb();
  await discover(db, 'osm:1', 1000);
  const trip = await startTrip(db, '  Week-end\nà Suomenlinna ', 2000);
  expect(trip.name).toBe('Week-end à Suomenlinna');
  await discover(db, 'osm:2', 3000);
  expect(await listTripDiscoveries(db, trip.id)).toEqual([{ discoveredAt: 3000 }]);
});

test('only one trip can be active', async () => {
  const db = await freshDb();
  await startTrip(db, 'A', 1000);
  await expect(startTrip(db, 'B', 2000)).rejects.toThrow();
  expect(await listTrips(db)).toHaveLength(1);
});

test('an empty name gets the date of the start', async () => {
  const db = await freshDb();
  const trip = await startTrip(db, '   ', Date.UTC(2026, 10, 8, 12));
  expect(trip.name).toMatch(/^Voyage du 8 novembre$/);
});

test('stopping files the places of the period and can end at the last place', async () => {
  const db = await freshDb();
  await startTrip(db, 'Laponie', 0);
  await discover(db, 'osm:1', HOUR);
  const ended = await stopTrip(db, 'lastPlace', 5 * DAY);
  expect(ended?.endedAt).toBe(HOUR);
  expect(await getActiveTrip(db)).toBeNull();
});

test('the stop sheet offers to erase a trip started by mistake, or the last place after a day', async () => {
  const db = await freshDb();
  const trip = await startTrip(db, 'A', 0);
  expect(stopChoice(await summarizeTrip(db, trip, 60_000))).toEqual({ kind: 'mistake' });
  await discover(db, 'osm:1', HOUR);
  expect(stopChoice(await summarizeTrip(db, trip, 2 * HOUR))).toEqual({ kind: 'now' });
  expect(stopChoice(await summarizeTrip(db, trip, 3 * DAY))).toEqual({
    kind: 'nowOrLastPlace',
    lastPlaceAt: HOUR,
  });
});

test('the summary counts places, distance and duration of the period only', async () => {
  const db = await freshDb();
  await addPathPoint(db, { latitude: 60, longitude: 24, recordedAt: 0 });
  const trip = await startTrip(db, 'A', 1000);
  await addPathPoint(db, { latitude: 60, longitude: 24, recordedAt: 2000 });
  await addPathPoint(db, { latitude: 60.001, longitude: 24, recordedAt: 62_000 });
  const summary = await summarizeTrip(db, trip, 100_000);
  expect(Math.round(summary.meters)).toBe(111);
  expect(summary.durationMs).toBe(99_000);
  expect(summary.places).toBe(0);
});

test('deleting a trip keeps its places, and its path unless asked', async () => {
  const db = await freshDb();
  const trip = await startTrip(db, 'A', 0);
  await discover(db, 'osm:1', 10);
  await addPathPoint(db, { latitude: 60, longitude: 24, recordedAt: 20 });
  await deleteTrip(db, trip, false, 100);
  expect(await listPathPoints(db)).toHaveLength(1);
  const db2 = await freshDb();
  const trip2 = await startTrip(db2, 'B', 0);
  await addPathPoint(db2, { latitude: 60, longitude: 24, recordedAt: 20 });
  await deleteTrip(db2, trip2, true, 100);
  expect(await listPathPoints(db2)).toHaveLength(0);
  expect(await listTrips(db2)).toHaveLength(0);
});

test('a trip forgotten for 14 days stops at its last place, shows its notice once, and can resume', async () => {
  const db = await freshDb();
  const trip = await startTrip(db, 'Laponie', 0);
  await discover(db, 'osm:1', HOUR);
  const state = await loadTrips(db, HOUR + 14 * DAY, true);
  expect(state.active).toBeNull();
  expect(state.autoStopped?.trip).toMatchObject({ id: trip.id, endedAt: HOUR });

  await discover(db, 'osm:2', 15 * DAY);
  expect(await resumeTrip(db, trip.id)).toBe(true);
  const resumed = await loadTrips(db, 15 * DAY, true);
  expect(resumed.active?.places).toBe(2);
  expect(resumed.autoStopped).toBeNull();
});

test('the banner asks after 3 quiet days, and an older trip cannot resume', async () => {
  const db = await freshDb();
  const old = await startTrip(db, 'A', 0);
  await stopTrip(db, 'now', HOUR);
  await startTrip(db, 'B', 2 * HOUR);
  expect((await loadTrips(db, 2 * HOUR + 3 * DAY, true)).reminderDays).toBe(3);
  expect(await resumeTrip(db, old.id)).toBe(false);
  await clearAutoStopNotice(db, old.id);
});

test('without reminders, a quiet trip neither asks nor stops on its own', async () => {
  const db = await freshDb();
  await startTrip(db, 'Helsinki', 0);
  const state = await loadTrips(db, 20 * DAY, false);
  expect(state.active?.trip.name).toBe('Helsinki');
  expect(state.reminderDays).toBeNull();
  expect(state.autoStopped).toBeNull();
});
