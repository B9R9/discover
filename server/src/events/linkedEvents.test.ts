import assert from 'node:assert/strict';
import { test } from 'node:test';

import { fetchLinkedEvents, parseLinkedEvent, selectEvents } from './linkedEvents.ts';

const exhibition = {
  '@id': 'https://api/event/kiasma:1/',
  id: 'kiasma:1',
  event_status: 'EventScheduled',
  start_time: '2026-10-09T07:00:00Z',
  end_time: '2027-02-14T15:00:00Z',
  keywords: [{ id: 'yso:p5121' }],
  name: { fi: 'Emma Ainala', en: 'Emma Ainala: Like a <b>Prayer</b>' },
  short_description: { en: 'Paintings by Emma Ainala.' },
  info_url: { en: 'https://kiasma.fi/en/' },
  offers: [{ is_free: false, price: { en: '0–23 €' } }],
  location: {
    id: 'tprek:20861',
    name: { fi: 'Nykytaiteen museo Kiasma', en: 'Museum of Contemporary Art Kiasma' },
    position: { type: 'Point', coordinates: [24.936619, 60.172062] },
    divisions: [{ type: 'neighborhood', name: { fi: 'Kluuvi' } }],
  },
};
const concert = {
  ...exhibition,
  '@id': 'https://api/event/hko:1/',
  id: 'hko:1',
  start_time: '2027-01-13T17:00:00Z',
  end_time: '2027-01-13T19:00:00Z',
  keywords: [{ id: 'yso:p11185' }],
};

test('an exhibition keeps its venue, its texts and its price', () => {
  assert.deepEqual(parseLinkedEvent(exhibition), {
    externalId: 'kiasma:1',
    kind: 'exhibition',
    title: 'Emma Ainala: Like a Prayer',
    description: 'Paintings by Emma Ainala.',
    texts: {
      fi: { title: 'Emma Ainala', description: '' },
      en: { title: 'Emma Ainala: Like a Prayer', description: 'Paintings by Emma Ainala.' },
    },
    placeName: 'Museum of Contemporary Art Kiasma',
    venueId: 'tprek:20861',
    area: 'Kluuvi',
    latitude: 60.172062,
    longitude: 24.936619,
    startsAt: '2026-10-09T07:00:00Z',
    endsAt: '2027-02-14T15:00:00Z',
    free: false,
    priceNote: '0–23 €',
    url: 'https://kiasma.fi/en/',
    imageUrl: '',
    imageCredit: '',
  });
});

test('keeps event images only under permitted licenses with photographer credit', () => {
  const withCcImage = parseLinkedEvent({
    ...exhibition,
    images: [
      {
        url: 'https://api.hel.fi/linkedevents/media/images/show.jpg',
        license: 'cc_by',
        photographer_name: 'Kansallisgalleria / Petri Virtanen',
      },
    ],
  });
  assert.equal(withCcImage?.imageUrl, 'https://api.hel.fi/linkedevents/media/images/show.jpg');
  assert.equal(withCcImage?.imageCredit, 'Kansallisgalleria / Petri Virtanen');

  const withUnknownLicense = parseLinkedEvent({
    ...exhibition,
    images: [
      {
        url: 'https://api.hel.fi/linkedevents/media/images/restricted.jpg',
        license: 'all_rights_reserved',
        photographer_name: 'Author',
      },
    ],
  });
  assert.equal(withUnknownLicense?.imageUrl, '');
  assert.equal(withUnknownLicense?.imageCredit, '');
});

test('what a visitor should not see is left out', () => {
  const tour = { ...exhibition, end_time: '2026-10-09T08:00:00Z' };
  const series = { ...concert, end_time: '2027-05-27T19:00:00Z' };
  const playground = {
    ...concert,
    location: { ...concert.location, name: { fi: 'Leikkipuisto Arabia' } },
  };
  const course = { ...concert, keywords: [{ id: 'yso:p1808' }] };
  const cancelled = { ...concert, event_status: 'EventCancelled' };
  const nowhere = { ...concert, location: null };
  for (const raw of [tour, series, playground, course, cancelled, nowhere, {}]) {
    assert.equal(parseLinkedEvent(raw), null);
  }
});

test('a link is never shown as a price, and a link that is not a web page is dropped', () => {
  const event = parseLinkedEvent({
    ...concert,
    offers: [{ is_free: false, price: { en: 'https://tickets.example' } }],
    info_url: { en: 'javascript:alert(1)' },
  });
  assert.equal(event?.priceNote, '');
  assert.equal(event?.url, '');
});

test('an exhibition is listed once, a concert on each of its dates', () => {
  const child = (parent: { '@id': string }, raw: object, id: string) => ({
    ...raw,
    id,
    '@id': `https://api/event/${id}/`,
    super_event: { '@id': parent['@id'] },
  });
  const tour = { ...concert, '@id': 'https://api/event/tour/', id: 'tour' };
  const rows = [
    exhibition,
    child(exhibition, exhibition, 'kiasma:week'),
    tour,
    child(tour, concert, 'tour:1'),
    child(tour, concert, 'tour:2'),
  ];
  assert.deepEqual(
    selectEvents(rows).map((event) => event.externalId),
    ['kiasma:1', 'tour:1', 'tour:2'],
  );
});

test('one event per language becomes one event, two shows in one gallery stay two', () => {
  const only = (language: string, id: string) => ({
    ...exhibition,
    id,
    '@id': id,
    name: { [language]: `Title ${language}` },
    short_description: {},
  });
  const [merged, ...rest] = selectEvents([only('fi', 'a'), only('sv', 'b'), only('en', 'c')]);
  assert.equal(rest.length, 0);
  assert.equal(merged?.title, 'Title en');
  assert.deepEqual(Object.keys(merged?.texts ?? {}).sort(), ['en', 'fi', 'sv']);
  assert.equal(selectEvents([only('fi', 'a'), only('fi', 'b')]).length, 2);
});

const answer = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });

test('every page is read, and a failure on any page stops the collection', async () => {
  const next = 'https://api.hel.fi/linkedevents/v1/event/?page=2';
  const pages = [
    answer(200, { meta: { next }, data: [exhibition] }),
    answer(200, { meta: { next: null }, data: [concert] }),
  ];
  const asked: string[] = [];
  const rows = await fetchLinkedEvents(new Date('2027-01-01T12:00:00Z'), (url) => {
    asked.push(String(url));
    return Promise.resolve(pages.shift()!);
  });
  assert.equal(rows.length, 2);
  assert.match(asked[0] ?? '', /start=2027-01-01&end=2027-04-01/);
  assert.equal(asked[1], next);

  const broken = [answer(200, { meta: { next }, data: [exhibition] }), answer(502, {})];
  await assert.rejects(
    fetchLinkedEvents(new Date(), () => Promise.resolve(broken.shift()!)),
    /502/,
  );
});
