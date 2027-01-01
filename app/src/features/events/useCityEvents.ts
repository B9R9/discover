import type { DetourEvent } from '@discover/shared';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';

import { getSetting, setSetting } from '@/db/settings';
import type { CityId } from '@/features/city/cities';
import { fetchEvents } from '@/features/outings/outingsApi';

import parisEvents from './parisEvents.json';

const PARIS_EVENTS: readonly DetourEvent[] = parisEvents;

// The events of the city, read from our API and kept on the phone: a traveller without data still
// sees the last programme. null while nothing is known yet.
// Paris is a list collected once and shipped with the app (npm run events -- paris).
export function useCityEvents(city: CityId): readonly DetourEvent[] | null {
  const db = useSQLiteContext();
  const [events, setEvents] = useState<DetourEvent[] | null>(null);
  useEffect(() => {
    if (city !== 'helsinki') return;
    let active = true;
    const load = async () => {
      const kept = await getSetting(db, 'cityEvents');
      if (active && kept) setEvents(kept);
      const result = await fetchEvents();
      if (active) setEvents(result.ok ? result.value : (kept ?? []));
      if (result.ok) await setSetting(db, 'cityEvents', result.value);
    };
    load().catch(console.warn);
    return () => {
      active = false;
    };
  }, [db, city]);
  return city === 'paris' ? PARIS_EVENTS : events;
}
