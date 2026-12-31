import { useSyncExternalStore } from 'react';

import type { CityId } from './cities';
import { currentCity, setCurrentCity } from './useCity';

// The city being opened, while its screen covers the app. null the rest of the time.
let next: CityId | null = null;
const listeners = new Set<() => void>();

function update(id: CityId | null): void {
  next = id;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

// False when there is nothing to do: already in this city, or a change is under way.
export function startCityChange(id: CityId): boolean {
  if (next !== null || id === currentCity().id) return false;
  update(id);
  return true;
}

// Called once the screen is opaque, so the old map never flashes into the new one.
export function applyCityChange(): void {
  if (next !== null) setCurrentCity(next);
}

export function endCityChange(): void {
  update(null);
}

export function useNextCity(): CityId | null {
  return useSyncExternalStore(subscribe, () => next);
}
