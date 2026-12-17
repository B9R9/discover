import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { getAutoStopNotice, listTrips } from '@/db/trips';
import type { Db } from '@/db/types';
import { FEATURES } from '@/features/flags/features';

import { applyAutoStop } from './autoStop';
import { syncTripReminders } from './tripReminders';
import { checkTrip } from './tripRules';
import { summarizeTrip, type TripSummary } from './trips';

export interface TripsState {
  active: TripSummary | null;
  ended: TripSummary[];
  // Days since the start of an active trip without a new place for 3 days: the banner asks if it still runs.
  reminderDays: number | null;
  // A trip that stopped on its own, whose sheet has not been shown yet.
  autoStopped: TripSummary | null;
}

const EMPTY: TripsState = { active: null, ended: [], reminderDays: null, autoStopped: null };

export async function loadTrips(
  db: Db,
  now: number,
  reminders: boolean = FEATURES.tripReminders,
): Promise<TripsState> {
  if (reminders) await applyAutoStop(db, now);
  const summaries = await Promise.all(
    (await listTrips(db)).map((trip) => summarizeTrip(db, trip, now)),
  );
  const active = summaries.find((s) => s.trip.status === 'active') ?? null;
  const check = active ? checkTrip(active, now) : null;
  const notice = await getAutoStopNotice(db);
  return {
    active,
    ended: summaries.filter((s) => s.trip.status === 'ended'),
    reminderDays: reminders && check?.kind === 'remind' ? check.days : null,
    autoStopped: summaries.find((s) => s.trip.id === notice?.id) ?? null,
  };
}

// Read on focus: a trip started in Moi shows on the map, and a photo adds a place to the active one.
export function useTrips(db: Db): [TripsState, () => void] {
  const [state, setState] = useState<TripsState>(EMPTY);
  const reload = useCallback(() => {
    const now = Date.now();
    loadTrips(db, now)
      .then((next) => {
        setState(next);
        return FEATURES.tripReminders ? syncTripReminders(next.active, now) : undefined;
      })
      .catch(console.warn);
  }, [db]);
  useFocusEffect(reload);
  return [state, reload];
}
