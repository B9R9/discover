import type { GuidePlace } from '@/features/places/useGuidePlaces';
import type { Mood } from '@/features/places/guideMoods';

import { CITIES } from './cities';
import { isValidDestinationPack, validateDestinationPack } from './destinationPack';

const place = (overrides: Partial<GuidePlace> = {}): GuidePlace => ({
  id: 'por-0',
  kind: 2,
  name: 'Porvoo Cathedral',
  address: 'Porvoo',
  url: 'https://www.porvoonseurakunta.fi/',
  fr: 'Cathédrale de Porvoo',
  en: 'Porvoo Cathedral',
  fi: 'Porvoon tuomiokirkko',
  latitude: 60.39716,
  longitude: 25.65798,
  ...overrides,
});

const mood = (overrides: Partial<Mood> = {}): Mood => ({
  key: 'history',
  fr: 'Histoire',
  en: 'History',
  tip: 'Voir la cathédrale.',
  hint: 'See the cathedral.',
  ids: ['por-0'],
  ...overrides,
});

const validPack = {
  places: [place()],
  moods: [mood()],
  walks: [
    {
      name: 'Porvoo old town',
      waypoints: [
        [25.657, 60.395],
        [25.66, 60.397],
      ],
    },
  ],
};

test('accepts a complete destination pack inside its own bounds', () => {
  expect(validateDestinationPack(CITIES.porvoo, validPack)).toEqual([]);
});

test('rejects malformed external packs without throwing', () => {
  expect(isValidDestinationPack(CITIES.porvoo, null)).toBe(false);
  expect(isValidDestinationPack(CITIES.porvoo, { places: null, moods: [] })).toBe(false);
  expect(isValidDestinationPack(CITIES.porvoo, { places: [null], moods: [] })).toBe(false);
});

test('reports invalid places, moods and walks with the destination id', () => {
  const errors = validateDestinationPack(CITIES.porvoo, {
    places: [place({ id: 'duplicate', en: '' }), place({ id: 'duplicate', longitude: 0 })],
    moods: [mood({ ids: ['missing'] })],
    walks: [
      {
        name: 'Outside',
        waypoints: [
          [0, 0],
          [0.01, 0.01],
        ],
      },
    ],
  });

  expect(errors.length).toBeGreaterThanOrEqual(5);
  expect(errors.every((error) => error.startsWith('porvoo:'))).toBe(true);
  expect(errors.some((error) => error.includes('duplicate'))).toBe(true);
  expect(errors.some((error) => error.includes('mood'))).toBe(true);
  expect(errors.some((error) => error.includes('walk'))).toBe(true);
});
