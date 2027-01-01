import type { AreaId, SharedWalk } from '@discover/shared';

import type { TranslationKey } from '@/lib/i18n/t';

export const CITY_IDS = ['helsinki', 'paris'] as const;
export type CityId = (typeof CITY_IDS)[number];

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

// Editorial catalogue only. Keep the GPS at the real location, even outside the city.
export function isCityWalk(
  city: City,
  walk: Pick<SharedWalk, 'pieces' | 'mine' | 'pseudo'>,
): boolean {
  const start = walk.pieces[0]?.[0];
  return Boolean(start) && !walk.mine && walk.pseudo === null && isInCity(city, start!);
}

// "Paris : le Marais" -> "le Marais": the city is already the title of the screen.
export function walkTitle(name: string): string {
  return name.replace(/^(Helsinki|Paris) : /, '');
}
