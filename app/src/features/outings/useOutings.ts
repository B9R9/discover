import type { DetourEvent } from '@discover/shared';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { fetchEvents } from './outingsApi';

// The coming outings we add by hand, read again each time the tab comes into view.
// The collected ones have a venue: they show on its card and in Explorer instead.
export function useOutings(): DetourEvent[] {
  const [events, setEvents] = useState<DetourEvent[]>([]);
  const reload = useCallback(() => {
    fetchEvents()
      .then((result) => {
        if (result.ok) setEvents(result.value.filter((event) => !event.venueId));
      })
      .catch(console.warn);
  }, []);
  useFocusEffect(reload);
  return events;
}
