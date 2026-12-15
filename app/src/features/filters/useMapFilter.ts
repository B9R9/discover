import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';

import { listDiscoveryKeys, type DiscoveryKey } from '@/db/discoveries';
import { getSetting, setSetting } from '@/db/settings';
import { listTrips, type Trip } from '@/db/trips';
import type { Db } from '@/db/types';

import { filterTest, NO_FILTER, withExistingTrips, type MapFilter } from './mapFilter';

export interface MapFilterState {
  filter: MapFilter;
  trips: Trip[];
  discoveries: DiscoveryKey[];
  // Discovered places the filter keeps; null when nothing is filtered.
  visibleIds: Set<string> | null;
  change: (next: MapFilter) => void;
}

// Read again on focus: trips and discoveries change in Moi and in the camera.
export function useMapFilter(db: Db, onChange: () => void): MapFilterState {
  const [filter, setFilter] = useState<MapFilter>(NO_FILTER);
  const [trips, setTrips] = useState<Trip[]>([]);
  const [discoveries, setDiscoveries] = useState<DiscoveryKey[]>([]);
  const [now, setNow] = useState(0);

  useFocusEffect(
    useCallback(() => {
      async function load() {
        const all = await listTrips(db);
        setTrips(all);
        setDiscoveries(await listDiscoveryKeys(db));
        setFilter(withExistingTrips(await getSetting(db, 'mapFilter'), all));
        setNow(Date.now());
      }
      load().catch(console.warn);
    }, [db]),
  );

  const change = useCallback(
    (next: MapFilter) => {
      setFilter(next);
      setNow(Date.now());
      // The fog reads the saved filter: wake it once the filter is written.
      setSetting(db, 'mapFilter', next).then(onChange).catch(console.warn);
    },
    [db, onChange],
  );

  const visibleIds = useMemo(() => {
    const keep = filterTest(filter, trips, now);
    if (!keep.key) return null;
    return new Set(discoveries.filter(keep.discovery).map((d) => d.placeId));
  }, [filter, trips, discoveries, now]);

  return { filter, trips, discoveries, visibleIds, change };
}
