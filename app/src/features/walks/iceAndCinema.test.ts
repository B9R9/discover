import type { IceStatusResponse, SharedWalk } from '@discover/shared';

import { filterWalks, isCinemaWalk } from './filterWalks';
import { openIceTracks } from './useIceWalkStatus';

const NOW = new Date('2027-01-20T12:00:00Z');

const makeWalk = (id: string, name: string, durationSeconds: number): SharedWalk => ({
  id,
  name,
  pseudo: null,
  mine: false,
  path: [],
  pieces: [],
  stops: [],
  distanceMeters: 2000,
  durationSeconds,
  createdAt: '2027-01-01T00:00:00Z',
});

test('openIceTracks enforces fail-closed 18h freshness and open status', () => {
  const fresh: IceStatusResponse = {
    cityId: 'helsinki',
    checkedAt: '2027-01-20T06:00:00Z',
    tracks: [
      {
        id: '1',
        name: 'Laajalahti',
        status: 'open',
        condition: 'good',
        url: 'https://ulkoliikunta.fi',
      },
      {
        id: '2',
        name: 'Vuosaari',
        status: 'closed',
        condition: 'closed',
        url: 'https://ulkoliikunta.fi',
      },
      {
        id: '3',
        name: 'Seurasaari',
        status: 'unknown',
        condition: 'unknown',
        url: 'https://ulkoliikunta.fi',
      },
    ],
  };
  expect(openIceTracks(fresh, NOW).map((t) => t.id)).toEqual(['1']);

  const stale: IceStatusResponse = {
    ...fresh,
    checkedAt: '2027-01-19T12:00:00Z',
  };
  expect(openIceTracks(stale, NOW)).toEqual([]);
  expect(openIceTracks(null, NOW)).toEqual([]);
});

test('cinema walk filter selects only film-location walks', () => {
  const walks: SharedWalk[] = [
    makeWalk('1', 'Paris : le Marais', 3600),
    makeWalk('2', "Paris : cinéma à Montmartre, d'Amélie Poulain à Minuit à Paris", 2400),
    makeWalk('3', "Helsinki : cinéma, sur les pas d'Aki Kaurismäki", 3000),
  ];

  expect(isCinemaWalk(walks[0]!)).toBe(false);
  expect(filterWalks(walks, 'cinema', null)).toHaveLength(2);
});
