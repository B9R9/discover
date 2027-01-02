import type { AreaId, SharedWalk } from '@discover/shared';

import { distanceMeters } from '@/lib/geo';
import type { TranslationKey } from '@/lib/i18n/t';

import { DESTINATION_IDS, DESTINATIONS, type CountryId, type DestinationId } from './destinations';

export const CITY_IDS = DESTINATION_IDS;
export type CityId = DestinationId;

// Only these destinations currently have a complete local audio pack.
// Keep this separate from CITY_IDS, which describes every selectable destination.
export const AUDIO_CITY_IDS = ['helsinki', 'paris'] as const;
export type AudioCityId = (typeof AUDIO_CITY_IDS)[number];

// Content can arrive one destination at a time; the catalog itself is already complete.
export const CONTENT_CITY_IDS = [
  'helsinki',
  'paris',
  'porvoo',
  'turku',
  'tampere',
  'rovaniemi',
  'fiskars',
  'billnas',
  'mathildedal',
  'blanc-mesnil',
  'bordeaux',
  'new-york',
] as const;

// Short suburban ring for the "Aux alentours" filter: never pulls in another autonomous city.
export const AROUND_CITY_MARGIN_KM = 15;

export interface City {
  id: CityId;
  areaId: AreaId;
  name: string;
  countryId: CountryId;
  country: TranslationKey;
  countryLine: TranslationKey;
  listenLine: TranslationKey;
  timeZone: string;
  // [longitude, latitude]. Also the position shown while GPS navigation is off.
  center: [number, number];
  // [west, south, east, north]
  bounds: [number, number, number, number];
  // Optional override for the short suburban "Aux alentours" ring (km outside bounds).
  aroundMarginKm?: number;
}

const COUNTRY_COPY: Record<CountryId, Pick<City, 'country' | 'countryLine'>> = {
  finland: { country: 'city.finland', countryLine: 'walks.countryLine' },
  france: { country: 'city.france', countryLine: 'walks.countryLineFrance' },
  usa: { country: 'city.usa', countryLine: 'walks.countryLineUsa' },
};

// Keep the existing Helsinki/Paris audio titles until each destination has its own pack.
const LEGACY_LISTEN_LINES: Partial<Record<CityId, TranslationKey>> = {
  helsinki: 'walks.listenCity',
  paris: 'walks.listenParis',
};

export const CITIES = Object.fromEntries(
  DESTINATIONS.map((destination) => [
    destination.id,
    {
      id: destination.id,
      areaId: destination.id,
      name: destination.name,
      countryId: destination.countryId,
      ...COUNTRY_COPY[destination.countryId],
      listenLine: LEGACY_LISTEN_LINES[destination.id] ?? 'walks.listenDestination',
      timeZone: destination.timeZone,
      center: destination.center,
      bounds: destination.bounds,
    },
  ]),
) as Record<CityId, City>;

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
  const city = Object.values(CITIES).find((entry) => name.startsWith(`${entry.name} : `));
  return city ? name.slice(city.name.length + 3) : name;
}
