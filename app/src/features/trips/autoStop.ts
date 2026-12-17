import { endTrip, getActiveTrip } from '@/db/trips';
import type { Db } from '@/db/types';
import { listPathPoints } from '@/db/walkedPaths';

import { autoStopEnd, checkTrip } from './tripRules';
import { summarizeTrip } from './trips';

// Run when the app reads its trips: a trip forgotten for 14 days stops on its own (spec voyage 3.6).
export async function applyAutoStop(db: Db, now: number): Promise<void> {
  const trip = await getActiveTrip(db);
  if (!trip) return;
  const summary = await summarizeTrip(db, trip, now);
  if (checkTrip(summary, now).kind !== 'autoStop') return;
  const lastPoint = (await listPathPoints(db, trip.startedAt, now)).at(-1)?.recordedAt ?? null;
  await endTrip(db, trip.id, autoStopEnd(summary, lastPoint), 'auto');
}
