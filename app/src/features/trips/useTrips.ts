import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { listTrips } from '@/db/trips';
import type { Db } from '@/db/types';

import { summarizeTrip, type TripSummary } from './trips';

export interface TripsState {
  active: TripSummary | null;
  ended: TripSummary[];
}

// Read on focus: a trip started in Moi shows on the map, and a photo adds a place to the active one.
export function useTrips(db: Db): [TripsState, () => void] {
  const [state, setState] = useState<TripsState>({ active: null, ended: [] });
  const reload = useCallback(() => {
    async function load() {
      const now = Date.now();
      const summaries = await Promise.all(
        (await listTrips(db)).map((trip) => summarizeTrip(db, trip, now)),
      );
      setState({
        active: summaries.find((s) => s.trip.status === 'active') ?? null,
        ended: summaries.filter((s) => s.trip.status === 'ended'),
      });
    }
    load().catch(console.warn);
  }, [db]);
  useFocusEffect(reload);
  return [state, reload];
}
