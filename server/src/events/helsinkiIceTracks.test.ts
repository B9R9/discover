import assert from 'node:assert/strict';
import { test } from 'node:test';

import { fetchHelsinkiIceStatus, parseHelsinkiIceTracks } from './helsinkiIceTracks.ts';

test('parseHelsinkiIceTracks maps official condition values and ignores non-ice rows', () => {
  const tracks = parseHelsinkiIceTracks({
    results: [
      {
        id: 42,
        name: { fi: 'Laajalahti retkiluistelurata', en: 'Laajalahti Ice Track' },
        observations: [{ property: 'condition', value: { en: 'good', fi: 'hyvä' } }],
      },
      {
        id: 99,
        name: { fi: 'Vuosaari jääreitti' },
        observations: [{ property: 'condition', value: { en: 'closed', fi: 'suljettu' } }],
      },
      {
        id: 100,
        name: { fi: 'Random indoor gym' },
        observations: [{ property: 'condition', value: { en: 'good' } }],
      },
    ],
  });
  assert.deepEqual(tracks, [
    {
      id: 'hel-ice-42',
      name: 'Laajalahti retkiluistelurata',
      status: 'open',
      condition: 'good',
      url: 'https://ulkoliikunta.fi/en/',
    },
    {
      id: 'hel-ice-99',
      name: 'Vuosaari jääreitti',
      status: 'closed',
      condition: 'closed',
      url: 'https://ulkoliikunta.fi/en/',
    },
  ]);
});

test('fetchHelsinkiIceStatus fails closed with empty tracks on network error or bad status', async () => {
  const res = await fetchHelsinkiIceStatus(new Date('2027-01-02T10:00:00Z'), () =>
    Promise.resolve(new Response('error', { status: 503 })),
  );
  assert.equal(res.cityId, 'helsinki');
  assert.deepEqual(res.tracks, []);
});
