import type { SharedWalk } from '@discover/shared';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { DEMO_WALKS } from '@/features/demo/demoData';
import { isHelsinkiWalk } from './pilotCity';
import { fetchWalks } from '@/features/social/walksApi';

// Mode démo : retourne les balades de démo sans appel API.
// Pour désactiver, remplacer le corps de reload par le code original.
const DEMO_MODE = true;

// The walks made by Détour, and those of the user and their friends when signed in; read again when the tab comes into view.
export function useWalks(): [SharedWalk[], () => void] {
  const [walks, setWalks] = useState<SharedWalk[]>([]);
  const reload = useCallback(() => {
    if (DEMO_MODE) {
      setWalks(DEMO_WALKS.filter(isHelsinkiWalk));
      return;
    }
    fetchWalks()
      .then((result) => {
        if (result.ok) setWalks(result.value.filter(isHelsinkiWalk));
      })
      .catch(console.warn);
  }, []);

  useFocusEffect(reload);
  return [walks, reload];
}
