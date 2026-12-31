import { useSyncExternalStore } from 'react';

import { CITIES, type City, type CityId } from './cities';

// Shared by the map and the walks tab, which stay mounted side by side.
let current: CityId = 'helsinki';
const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function setCurrentCity(id: CityId): void {
  if (id === current) return;
  current = id;
  listeners.forEach((listener) => listener());
}

export function currentCity(): City {
  return CITIES[current];
}

export function useCity(): City {
  return useSyncExternalStore(subscribe, currentCity);
}
