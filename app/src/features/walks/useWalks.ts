import type { SharedWalk } from '@discover/shared';
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useMemo, useState } from 'react';

import { fetchWalks } from '@/features/social/walksApi';
import { getSharedWalks, loadSharedWalks } from '@/features/demo/demoWalks';
import { isCityWalk } from '@/features/city/cities';
import { useCity } from '@/features/city/useCity';

// Mode démo : charge les balades de la ville choisie avec leurs tracés à pied.
const DEMO_MODE = true;

// The walks made by Détour, and those of the user and their friends when signed in; read again when the tab comes into view.
export function useWalks(includeAround = false): [SharedWalk[], () => void] {
  const db = useSQLiteContext();
  const city = useCity();
  const [walks, setWalks] = useState<SharedWalk[]>([]);
  const reload = useCallback(() => {
    if (DEMO_MODE) {
      // The list does not wait for the routes, which can take seconds the first time.
      setWalks((shown) =>
        shown.some((walk) => isCityWalk(city, walk, includeAround)) ? shown : getSharedWalks(city),
      );
      loadSharedWalks(db, city).then(setWalks).catch(console.warn);
      return;
    }
    fetchWalks()
      .then((result) => {
        if (result.ok) setWalks(result.value);
      })
      .catch(console.warn);
  }, [db, city, includeAround]);

  useFocusEffect(reload);
  // Filtered here, not when stored: the walks of the previous city may still be loading.
  const shown = useMemo(
    () => walks.filter((walk) => isCityWalk(city, walk, includeAround)),
    [walks, city, includeAround],
  );
  return [shown, reload];
}
