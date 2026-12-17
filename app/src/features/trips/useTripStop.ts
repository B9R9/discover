import { useCallback, useState } from 'react';

import type { Trip } from '@/db/trips';
import type { Db } from '@/db/types';

import { summarizeTrip, type TripSummary } from './trips';

// The stop sheet needs figures read at the moment of the touch (a trip of 1 min or of 3 days asks differently).
export function useTripStop(db: Db): [TripSummary | null, (trip: Trip) => void, () => void] {
  const [summary, setSummary] = useState<TripSummary | null>(null);
  const open = useCallback(
    (trip: Trip) => {
      summarizeTrip(db, trip, Date.now()).then(setSummary).catch(console.warn);
    },
    [db],
  );
  const close = useCallback(() => setSummary(null), []);
  return [summary, open, close];
}
