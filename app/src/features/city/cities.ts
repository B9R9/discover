import type { AreaId, SharedWalk } from '@discover/shared';

import { distanceMeters } from '@/lib/geo';
import type { TranslationKey } from '@/lib/i18n/t';

export const CITY_IDS = ['helsinki', 'paris'] as const;
export type CityId = (typeof CITY_IDS)[number];

// Short suburban ring for the "Aux alentours" filter: never pulls in another autonomous city.
export const AROUND_CITY_MARGIN_KM = 15;

export interface City {
  id: CityId;
  areaId: AreaId;
  name: string;
  country: TranslationKey;
  countryLine: TranslationKey;
  listenLine: TranslationKey;
  // [longitude, latitude]. Also the position shown while GPS navigation is off.
  center: [number, number];
  // [west, south, east, north]
  bounds: [number, number, number, number];
  // Optional override for the short suburban "Aux alentours" ring (km outside bounds).
  aroundMarginKm?: number;
}

export const CITIES: Record<CityId, City> = {
  helsinki: {
    id: 'helsinki',
    areaId: 'helsinki',
    name: 'Helsinki',
    country: 'city.finland',
    countryLine: 'walks.countryLine',
    listenLine: 'walks.listenCity',
    center: [24.9384, 60.1699],
    bounds: [24.8, 60.1, 25.25, 60.3],
  },
  paris: {
    id: 'paris',
    areaId: 'paris',
    name: 'Paris',
    country: 'city.france',
    countryLine: 'walks.countryLineFrance',
    listenLine: 'walks.listenParis',
    center: [2.3488, 48.8606],
    bounds: [2.22, 48.81, 2.47, 48.91],
  },
};

export function isInCity(city: City, [longitude, latitude]: readonly [number, number]): boolean {
  const [west, south, east, north] = city.bounds;
  return longitude >= west && longitude <= east && latitude >= south && latitude <= north;
}

// Distance in km from a coordinate to the nearest point inside a bounding box (0 when inside).
export function distanceToBoundsKm(
  bounds: readonly [number, number, number, number],
  [longitude, latitude]: readonly [number, number],
): number {
  const [west, south, east, north] = bounds;
  const clampedLon = Math.min(Math.max(longitude, west), east);
  const clampedLat = Math.min(Math.max(latitude, south), north);
  if (clampedLon === longitude && clampedLat === latitude) return 0;
  return (
    distanceMeters({ longitude, latitude }, { longitude: clampedLon, latitude: clampedLat }) / 1000
  );
}

// True only for points strictly outside `city.bounds`, within its short suburban margin (12-15 km),
// and NOT belonging to any other autonomous city in the catalog.
export function isAroundCity(
  city: City,
  coord: readonly [number, number],
  allCities: readonly City[] = Object.values(CITIES),
): boolean {
  if (isInCity(city, coord)) return false;
  if (allCities.some((other) => other.id !== city.id && isInCity(other, coord))) return false;
  const margin = city.aroundMarginKm ?? AROUND_CITY_MARGIN_KM;
  return distanceToBoundsKm(city.bounds, coord) <= margin;
}

// Editorial catalogue only. Keep the GPS at the real location, even outside the city.
export function isCityWalk(
  city: City,
  walk: Pick<SharedWalk, 'pieces' | 'mine' | 'pseudo'>,
  includeAround = false,
): boolean {
  const start = walk.pieces[0]?.[0];
  if (!start || walk.mine || walk.pseudo !== null) return false;
  return isInCity(city, start) || (includeAround && isAroundCity(city, start));
}

// "Paris : le Marais" -> "le Marais": the city is already the title of the screen.
export function walkTitle(name: string): string {
  return name.replace(/^(Helsinki|Paris) : /, '');
}
