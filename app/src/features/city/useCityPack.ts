import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';

import type { City } from './cities';
import { readCachedCityPack, syncCityPack } from './cityPackSync';
import { isValidDestinationPack, type DestinationPackInput } from './destinationPack';
import { isCityPackDeleted } from './cityPackStorage';

function validPayload(city: City, value: unknown): DestinationPackInput | null {
  return isValidDestinationPack(city, value) ? value : null;
}

interface CityPackState {
  cityId: City['id'];
  pack: DestinationPackInput | null;
}

/** Loads a city pack from Android SQLite, then refreshes it from the opt-in demo API. */
export function useCityPack(city: City): DestinationPackInput | null {
  const db = useSQLiteContext();
  const [state, setState] = useState<CityPackState>({ cityId: city.id, pack: null });

  useEffect(() => {
    let active = true;

    async function load() {
      if (await isCityPackDeleted(db, city.id)) {
        if (active) setState({ cityId: city.id, pack: null });
        return;
      }
      const cached = await readCachedCityPack<unknown>(db, city.id);
      const cachedPayload = cached ? validPayload(city, cached.payload) : null;
      if (active) setState({ cityId: city.id, pack: cachedPayload });

      const baseUrl = process.env.EXPO_PUBLIC_CITY_PACK_API_URL;
      if (!baseUrl) return;
      const result = await syncCityPack<unknown>(db, city.id, baseUrl, undefined, (value) =>
        isValidDestinationPack(city, value),
      );
      const nextPayload = result.pack ? validPayload(city, result.pack.payload) : null;
      if (active && nextPayload) setState({ cityId: city.id, pack: nextPayload });
    }

    void load().catch(() => undefined);
    return () => {
      active = false;
    };
  }, [db, city]);

  return state.cityId === city.id ? state.pack : null;
}
