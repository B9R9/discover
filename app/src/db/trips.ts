import type { Db } from './types';

export type EndReason = 'manual' | 'manual_last_place' | 'auto';

export interface Trip {
  id: string;
  name: string;
  status: 'active' | 'ended';
  startedAt: number;
  // IANA zone of the phone when the trip started: its dates are always shown in it.
  startedTz: string;
  endedAt: number | null;
}

const SELECT = `SELECT id, name, status, started_at AS startedAt, started_tz AS startedTz, ended_at AS endedAt
  FROM trips`;

export function getActiveTrip(db: Db): Promise<Trip | null> {
  return db.getFirstAsync<Trip>(`${SELECT} WHERE status = 'active'`, []);
}

export function listTrips(db: Db): Promise<Trip[]> {
  return db.getAllAsync<Trip>(`${SELECT} ORDER BY started_at DESC`, []);
}

// The unique index refuses a second active trip: the caller gets the error, nothing is written.
export async function addActiveTrip(
  db: Db,
  trip: Pick<Trip, 'id' | 'name' | 'startedAt' | 'startedTz'>,
): Promise<void> {
  await db.runAsync(
    `INSERT INTO trips (id, name, status, started_at, started_tz, created_at)
     VALUES (?, ?, 'active', ?, ?, ?)`,
    [trip.id, trip.name, trip.startedAt, trip.startedTz, trip.startedAt],
  );
}

// Ends the trip, then files in it the discoveries of its period made outside any trip (spec R7).
export async function endTrip(
  db: Db,
  id: string,
  endedAt: number,
  reason: EndReason,
): Promise<void> {
  await db.execAsync('BEGIN');
  try {
    const auto = reason === 'auto' ? 1 : 0;
    await db.runAsync(
      `UPDATE trips SET status = 'ended', ended_at = MAX(?, started_at), end_reason = ?,
         auto_ended = ?, notice_pending = ?
       WHERE id = ? AND status = 'active'`,
      [endedAt, auto ? null : reason, auto, auto, id],
    );
    await fileLooseDiscoveries(db, id);
    await db.execAsync('COMMIT');
  } catch (error) {
    await db.execAsync('ROLLBACK');
    throw error;
  }
}

// Discoveries made outside any trip during its period are filed in it (spec R7, R9).
async function fileLooseDiscoveries(db: Db, id: string): Promise<void> {
  await db.runAsync(
    `UPDATE discovered_places SET trip_id = ?
     WHERE trip_id IS NULL AND discovered_at BETWEEN
       (SELECT started_at FROM trips WHERE id = ?)
       AND (SELECT COALESCE(ended_at, ?) FROM trips WHERE id = ?)`,
    [id, id, Number.MAX_SAFE_INTEGER, id],
  );
}

// The trip that stopped on its own and whose sheet has not been shown yet.
export function getAutoStopNotice(db: Db): Promise<Trip | null> {
  return db.getFirstAsync<Trip>(
    `${SELECT} WHERE notice_pending = 1 AND status = 'ended' ORDER BY started_at DESC`,
    [],
  );
}

export async function clearAutoStopNotice(db: Db, id: string): Promise<void> {
  await db.runAsync('UPDATE trips SET notice_pending = 0 WHERE id = ?', [id]);
}

// Only the last trip can start again, and only if no trip began after it (spec R9). Places found meanwhile
// outside any trip are filed back in it.
export async function resumeTrip(db: Db, id: string): Promise<boolean> {
  await db.execAsync('BEGIN');
  try {
    const result = await db.runAsync(
      `UPDATE trips SET status = 'active', ended_at = NULL, end_reason = NULL, auto_ended = 0,
         notice_pending = 0
       WHERE id = ? AND status = 'ended'
         AND started_at = (SELECT MAX(started_at) FROM trips)
         AND NOT EXISTS (SELECT 1 FROM trips WHERE status = 'active')`,
      [id],
    );
    if (result.changes > 0) await fileLooseDiscoveries(db, id);
    await db.execAsync('COMMIT');
    return result.changes > 0;
  } catch (error) {
    await db.execAsync('ROLLBACK');
    throw error;
  }
}

export async function renameTrip(db: Db, id: string, name: string): Promise<void> {
  await db.runAsync('UPDATE trips SET name = ? WHERE id = ?', [name, id]);
}

// Places and fog stay (the foreign key empties trip_id). The walked points of the period go only if asked.
export async function deleteTrip(
  db: Db,
  trip: Trip,
  erasePath: boolean,
  now: number,
): Promise<void> {
  await db.execAsync('BEGIN');
  try {
    if (erasePath) {
      await db.runAsync('DELETE FROM walked_paths WHERE recorded_at BETWEEN ? AND ?', [
        trip.startedAt,
        trip.endedAt ?? now,
      ]);
    }
    // The foreign key would do it, but only on a connection with foreign_keys on: say it here too.
    await db.runAsync('UPDATE discovered_places SET trip_id = NULL WHERE trip_id = ?', [trip.id]);
    await db.runAsync('DELETE FROM trips WHERE id = ?', [trip.id]);
    await db.execAsync('COMMIT');
  } catch (error) {
    await db.execAsync('ROLLBACK');
    throw error;
  }
}

export interface TripPlace {
  discoveredAt: number;
}

export function listTripDiscoveries(db: Db, id: string): Promise<TripPlace[]> {
  return db.getAllAsync<TripPlace>(
    'SELECT discovered_at AS discoveredAt FROM discovered_places WHERE trip_id = ? ORDER BY discovered_at',
    [id],
  );
}

export interface TripPlaceDetail {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
}

// The places of a trip with their name and position, in the order they were found.
export function listTripPlaces(db: Db, id: string): Promise<TripPlaceDetail[]> {
  return db.getAllAsync<TripPlaceDetail>(
    `SELECT p.id, p.name, p.latitude, p.longitude
     FROM discovered_places d JOIN all_places p ON p.id = d.place_id
     WHERE d.trip_id = ? ORDER BY d.discovered_at`,
    [id],
  );
}
