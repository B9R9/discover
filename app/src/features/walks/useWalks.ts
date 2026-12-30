import type { SharedWalk, WalkStop } from '@discover/shared';
import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';

import { fetchWalks } from '@/features/social/walksApi';
import { cityWalks, type ALL_WALKS } from '@/features/demo/demoWalks';
import { isCityWalk } from '@/features/city/cities';
import { useCity } from '@/features/city/useCity';

// Mode démo : charge les balades de la ville choisie avec les routes OSRM (suit les rues).
const DEMO_MODE = true;

// Cache des routes OSRM par index de balade
const routeCache = new Map<number, [number, number][]>();

async function fetchRouteGeometry(waypoints: [number, number][]): Promise<[number, number][]> {
  if (waypoints.length < 2) return waypoints;
  const coords = waypoints.map(([lon, lat]) => `${lon},${lat}`).join(';');
  const url = `https://router.project-osrm.org/route/v1/foot/${coords}?geometries=geojson&overview=full`;
  try {
    const res = await fetch(url);
    const data = await res.json();
    if (data.code === 'Ok' && data.routes?.[0]?.geometry?.coordinates) {
      return data.routes[0].geometry.coordinates as [number, number][];
    }
  } catch (e) {
    console.warn('OSRM route failed', e);
  }
  return waypoints;
}

// Convertit une balade du JSON au format SharedWalk avec la route OSRM
async function toSharedWalk(walk: (typeof ALL_WALKS)[0], index: number): Promise<SharedWalk> {
  let route = routeCache.get(index);
  if (!route) {
    route = await fetchRouteGeometry(walk.waypoints);
    routeCache.set(index, route);
  }
  const stops: WalkStop[] = walk.waypoints.map((wp, j) => ({
    name: `Étape ${j + 1}`,
    position: wp,
  }));
  // Distance le long de la route OSRM
  let distanceMeters = 0;
  for (let k = 1; k < route.length; k++) {
    const [lon1, lat1] = route[k - 1];
    const [lon2, lat2] = route[k];
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    distanceMeters += 6371000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }
  return {
    id: `walk-${index}`,
    name: walk.name,
    pseudo: null,
    mine: false,
    path: route,
    pieces: [route],
    stops,
    distanceMeters: Math.round(distanceMeters),
    durationSeconds: Math.round((distanceMeters / 80) * 60),
    createdAt: new Date().toISOString(),
  };
}

// The walks made by Détour, and those of the user and their friends when signed in; read again when the tab comes into view.
export function useWalks(): [SharedWalk[], () => void] {
  const city = useCity();
  const [walks, setWalks] = useState<SharedWalk[]>([]);
  const reload = useCallback(() => {
    if (DEMO_MODE) {
      Promise.all(cityWalks(city).map(({ walk, index }) => toSharedWalk(walk, index)))
        .then(setWalks)
        .catch(console.warn);
      return;
    }
    fetchWalks()
      .then((result) => {
        if (result.ok) setWalks(result.value);
      })
      .catch(console.warn);
  }, [city]);

  useFocusEffect(reload);
  // Filtered here, not when stored: the walks of the previous city may still be loading.
  const shown = useMemo(() => walks.filter((walk) => isCityWalk(city, walk)), [walks, city]);
  return [shown, reload];
}
