import type { DetourEvent } from '@discover/shared';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';

import { getSetting, setSetting } from '@/db/settings';
import type { CityId } from '@/features/city/cities';
import { fetchEvents } from '@/features/outings/outingsApi';

import helsinkiEvents from './helsinkiEvents.json';
import parisEvents from './parisEvents.json';

const HELSINKI_EVENTS: readonly DetourEvent[] = helsinkiEvents;
const PARIS_EVENTS: readonly DetourEvent[] = parisEvents;
const NO_EVENTS: readonly DetourEvent[] = [];

// Helsinki reads the last programme cached on the phone (or the shipped Linked Events snapshot on
// first launch / while Render wakes up), then refreshes in the background from `/events`.
// Paris is a list collected once and shipped with the app (npm run events -- paris).
export function useCityEvents(city: CityId): readonly DetourEvent[] {
  const db = useSQLiteContext();
  const [helsinkiList, setHelsinkiList] = useState<readonly DetourEvent[]>(HELSINKI_EVENTS);

  useEffect(() => {
    if (city !== 'helsinki') return;
    let active = true;
    const load = async () => {
      const kept = await getSetting(db, 'cityEvents');
      if (active && kept && kept.length > 0) {
        setHelsinkiList(kept);
      }
      let result = await fetchEvents();
      if (!result.ok && active) {
        // One retry in case Render finished waking up right as the first request failed.
        result = await fetchEvents();
      }
      if (result.ok && result.value.length > 0) {
        if (active) setHelsinkiList(result.value);
        await setSetting(db, 'cityEvents', result.value);
      }
    };
    load().catch(console.warn);
    return () => {
      active = false;
    };
  }, [db, city]);

  if (city === 'helsinki') return helsinkiList;
  if (city === 'paris') return PARIS_EVENTS;
  return NO_EVENTS;
}
