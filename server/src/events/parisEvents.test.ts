import assert from 'node:assert/strict';
import { test } from 'node:test';

import { fetchParisEvents, parisTime, parisVenueId, parseParisRecord } from './parisEvents.ts';

const NOW = new Date('2027-01-10T12:00:00Z');
const concert = {
  id: '1',
  title: 'Requiem &amp; Gloria',
  lead_text: '<p>Un concert</p>',
  date_start: '2027-01-23T19:00:00+00:00',
  date_end: '2027-01-23T22:30:00+00:00',
  occurrences:
    '2027-01-23T19:00:00+02:00_2027-01-23T20:00:00+02:00;2027-01-23T21:30:00+02:00_2027-01-23T22:30:00+02:00',
  address_name: 'Église St Merry',
  address_zipcode: '75004',
  lat_lon: { lat: 48.859, lon: 2.3508 },
  price_type: 'gratuit',
  price_detail: null,
  qfap_tags: 'Concert',
  url: 'https://www.paris.fr/evenements/requiem-1',
};
const exhibition = {
  ...concert,
  id: '2',
  title: 'Eva Gonzalès',
  date_start: '2026-09-15T10:00:00+00:00',
  date_end: '2027-01-24T18:00:00+00:00',
  occurrences: null,
  address_name: 'Petit Palais - Musée des beaux-arts',
  qfap_tags: 'Expo;Peinture',
};

test('times of the source are Paris clock readings, whatever their offset', () => {
  assert.equal(parisTime('2027-01-23T20:30:00+00:00'), '2027-01-23T19:30:00.000Z');
  assert.equal(parisTime('2027-07-23T20:30:00+02:00'), '2027-07-23T18:30:00.000Z');
  assert.equal(parisTime('soon'), null);
});

test('the spellings of a venue give one id', () => {
  assert.equal(parisVenueId('Église St Merry'), parisVenueId('Eglise Saint-Merry'));
  assert.equal(parisVenueId('Le CENTQUATRE-PARIS (104)'), parisVenueId('CENTQUATRE'));
  assert.equal(parisVenueId("L'Institut du Monde Arabe"), 'paris:institut-du-monde-arabe');
  assert.equal(parisVenueId('La Cigale'), 'paris:cigale');
});

test('a concert is shown once per day, an exhibition over its whole period', () => {
  const [event, ...others] = parseParisRecord(concert, NOW);
  assert.equal(others.length, 0);
  assert.equal(event?.title, 'Requiem & Gloria');
  assert.equal(event?.description, 'Un concert');
  assert.equal(event?.startsAt, '2027-01-23T18:00:00.000Z');
  assert.equal(event?.free, true);
  const [show] = parseParisRecord(exhibition, NOW);
  assert.equal(show?.kind, 'exhibition');
  assert.equal(show?.venueId, 'paris:petit-palais');
  assert.equal(show?.endsAt, '2027-01-24T17:00:00.000Z');
});

test('past events, suburbs, libraries and workshops are left out', () => {
  for (const change of [
    { date_end: '2027-01-09T18:00:00+00:00' },
    { address_zipcode: '93100' },
    { address_name: 'Médiathèque Hélène Berr' },
    { address_name: 'Place' },
    { title: 'Visite guidée' },
    { lat_lon: null },
    { lat_lon: { lat: 48.856578, lon: 2.351828 } },
  ]) {
    assert.deepEqual(parseParisRecord({ ...exhibition, ...change }, NOW), []);
  }
});

test('a reply missing some records stops the job', async () => {
  const reply = (total: number) => () =>
    Promise.resolve(Response.json({ total_count: total, results: [concert, exhibition] }));
  assert.equal((await fetchParisEvents(NOW, reply(2))).length, 2);
  await assert.rejects(fetchParisEvents(NOW, reply(3)), /2 records read out of 3/);
});
