import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { ALL_WALKS, cityWalks, getSharedWalks } from '@/features/demo/demoWalks';
import { MOODS, SHORT_STOPS } from '@/features/places/guideMoods';
import { GUIDES } from '@/features/places/useGuidePlaces';
import { distanceMeters } from '@/lib/geo';

import {
  AUDIO_CITY_IDS,
  CITIES,
  CITY_IDS,
  CONTENT_CITY_IDS,
  isAroundCity,
  isCityWalk,
  isInCity,
  walkTitle,
} from './cities';
import { validateDestinationPack } from './destinationPack';
import { DESTINATIONS } from './destinations';

const root = join(__dirname, '../../../..');
const point = ([longitude, latitude]: [number, number]) => ({ longitude, latitude });

test('the app catalog contains every destination', () => {
  expect([...CITY_IDS].sort()).toEqual(DESTINATIONS.map((destination) => destination.id).sort());
  expect(Object.keys(CITIES)).toHaveLength(DESTINATIONS.length);
  expect([...AUDIO_CITY_IDS]).toEqual(['helsinki', 'paris']);
});

test('every bundled walk belongs to one city, whole, with steps a walker can link', () => {
  expect(CONTENT_CITY_IDS.flatMap((id) => cityWalks(CITIES[id]))).toHaveLength(ALL_WALKS.length);
  for (const id of CONTENT_CITY_IDS) {
    for (const { walk } of cityWalks(CITIES[id])) {
      expect(walk.waypoints.length).toBeGreaterThanOrEqual(2);
      walk.waypoints.forEach((step, i) => {
        expect(step).toHaveLength(2);
        expect(isInCity(CITIES[id], step)).toBe(true);
        if (i > 0) {
          const gap = distanceMeters(point(walk.waypoints[i - 1]!), point(step));
          expect(gap).toBeGreaterThan(20);
          expect(gap).toBeLessThan(2000);
        }
      });
    }
  }
});

test('Turku bounds include Saaronniemi beach on Ruissalo', () => {
  expect(isInCity(CITIES.turku, [22.0948574, 60.4216388])).toBe(true);
});

test('Porvoo has an old-town walk inside its own bounds', () => {
  const walks = getSharedWalks(CITIES.porvoo);
  expect(walks).toHaveLength(1);
  expect(walks[0]?.name).toBe('Porvoo : la vieille ville à pied');
  expect(walkTitle(walks[0]!.name)).toBe('la vieille ville à pied');
  expect(walks[0]?.path.length).toBeGreaterThanOrEqual(4);
  for (const point of walks[0]?.path ?? []) {
    expect(isInCity(CITIES.porvoo, point)).toBe(true);
  }
});

test('Turku has its centre and Aura walk inside its own bounds', () => {
  const walks = getSharedWalks(CITIES.turku);
  expect(walks).toHaveLength(1);
  expect(walks[0]?.name).toBe('Turku : le centre et l’Aura à pied');
  expect(walkTitle(walks[0]!.name)).toBe('le centre et l’Aura à pied');
  expect(walks[0]?.path.length).toBeGreaterThanOrEqual(4);
  for (const point of walks[0]?.path ?? []) {
    expect(isInCity(CITIES.turku, point)).toBe(true);
  }
});

test('Tampere has its centre, Pyynikki and sauna walks inside its bounds', () => {
  const walks = getSharedWalks(CITIES.tampere);
  expect(walks.map((walk) => walk.name)).toEqual([
    'Tampere : le centre et les usines à pied',
    'Tampere : Pyynikki et Rajaportti à pied',
    'Tampere : Rauhaniemi et Kaupinoja à pied',
  ]);
  for (const walk of walks) {
    expect(walk.path.length).toBeGreaterThanOrEqual(2);
    for (const point of walk.path) {
      expect(isInCity(CITIES.tampere, point)).toBe(true);
    }
  }
});

test('Rovaniemi has its Aalto centre and Ounasvaara walks inside its bounds', () => {
  const walks = getSharedWalks(CITIES.rovaniemi);
  expect(walks.map((walk) => walk.name)).toEqual([
    'Rovaniemi : le centre Aalto et les rivières à pied',
    'Rovaniemi : Ounasvaara nature à pied',
  ]);
  for (const walk of walks) {
    expect(walk.path.length).toBeGreaterThanOrEqual(2);
    for (const point of walk.path) {
      expect(isInCity(CITIES.rovaniemi, point)).toBe(true);
    }
  }
});

test('a walk is listed in its own city only', () => {
  const paris = getSharedWalks(CITIES.paris);
  expect(paris).toHaveLength(18);
  expect(paris.every((walk) => isCityWalk(CITIES.paris, walk))).toBe(true);
  expect(paris.some((walk) => isCityWalk(CITIES.helsinki, walk))).toBe(false);
  expect(walkTitle('Paris : Montmartre')).toBe('Montmartre');
});

test('isAroundCity covers only the short 15 km suburban ring and excludes other autonomous cities', () => {
  // Just north of Helsinki bounds (60.3 -> ~60.36, ~7 km out) -> included.
  expect(isAroundCity(CITIES.helsinki, [24.94, 60.36])).toBe(true);
  // Inside Helsinki bounds -> false (it is inside the city itself, not "around").
  expect(isAroundCity(CITIES.helsinki, [24.94, 60.17])).toBe(false);
  // Porvoo (~25.66, 60.39, ~24+ km east of Helsinki bounds) -> excluded (autonomous city!).
  expect(isAroundCity(CITIES.helsinki, [25.66, 60.39])).toBe(false);
  // Point belonging to another catalog city -> strictly excluded even if margin were huge.
  expect(
    isAroundCity(
      { ...CITIES.helsinki, aroundMarginKm: 5000 },
      CITIES.paris.center,
      Object.values(CITIES),
    ),
  ).toBe(false);
});

test.each(CONTENT_CITY_IDS)('the bundled %s walks are the ones of the server', (id) => {
  const read = (folder: string) =>
    readdirSync(join(root, folder))
      .filter((name) => name.startsWith(`${id}-`))
      .map((name) => [name, JSON.parse(readFileSync(join(root, folder, name), 'utf8'))]);
  const bundled = read('app/assets/walks');
  expect(bundled).toEqual(read('server/walks'));
  expect(cityWalks(CITIES[id])).toHaveLength(bundled.length);
});

test('guide places have unique ids and sit in their city', () => {
  const all = CONTENT_CITY_IDS.flatMap((id) => GUIDES[id] ?? []);
  expect(new Set(all.map((place) => place.id)).size).toBe(all.length);
  for (const id of CONTENT_CITY_IDS) {
    for (const place of GUIDES[id] ?? []) {
      expect(isInCity(CITIES[id], [place.longitude, place.latitude])).toBe(true);
    }
  }
});

test('each mood of Explore only suggests places of its city', () => {
  const keys = (MOODS.helsinki ?? []).map((mood) => mood.key);
  for (const id of CONTENT_CITY_IDS) {
    const known = (GUIDES[id] ?? []).map((place) => place.id);
    const moods = MOODS[id] ?? [];
    expect(moods.map((mood) => mood.key)).toEqual(keys);
    for (const mood of moods) {
      expect(mood.ids.length).toBeGreaterThan(0);
      expect(mood.ids.filter((place) => !known.includes(place))).toEqual([]);
    }
  }
  const all = CONTENT_CITY_IDS.flatMap((id) => (GUIDES[id] ?? []).map((place) => place.id));
  expect(SHORT_STOPS.filter((place) => !all.includes(place))).toEqual([]);
});

test.each(CONTENT_CITY_IDS)('the %s pack passes the common destination validator', (id) => {
  const errors = validateDestinationPack(CITIES[id], {
    places: GUIDES[id] ?? [],
    moods: MOODS[id] ?? [],
    walks: cityWalks(CITIES[id]).map(({ walk }) => walk),
  });
  expect(errors).toEqual([]);
});
