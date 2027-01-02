jest.mock('expo-sqlite', () => ({
  useSQLiteContext: () => ({
    getAllAsync: () => Promise.resolve([]),
    getFirstAsync: () => Promise.resolve(null),
    runAsync: () => Promise.resolve(),
  }),
}));
import type { DetourEvent } from '@discover/shared';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { CityEventsSection } from '@/components/CityEventsSection';
import { EventVenueCard } from '@/components/EventVenueCard';
import type { CityId } from '@/features/city/cities';
import { PlaceEvents } from '@/components/PlaceEvents';
import { parseEvents } from '@/features/outings/outingsApi';
import { setLanguage } from '@/lib/i18n/language';

import {
  currentEvents,
  eventDateLine,
  eventsAtPlace,
  eventText,
  eventVenues,
  feastDateLine,
  isEventActiveToday,
  placesWithEvents,
} from './cityEvents';
import { activeFeasts, feastsAtPlace, upcomingFeasts } from './feasts';
import { useCityEvents } from './useCityEvents';
import helsinkiEvents from './helsinkiEvents.json';
import parisEvents from './parisEvents.json';

// Sunday 10 January 2027, 12:00 local (last day of Lux Helsinki 2027: 6–10 Jan).
const NOW = new Date(2027, 0, 10, 12);
// Ordinary day with no active feast.
const QUIET_DAY = new Date(2027, 2, 20, 12);

const event = (id: string, over: Partial<DetourEvent> = {}): DetourEvent => ({
  id,
  title: `English ${id}`,
  kind: 'exhibition',
  theme: '',
  description: '',
  placeName: 'Kiasma',
  area: '',
  latitude: 60.17,
  longitude: 24.93,
  startsAt: '2026-10-09T07:00:00Z',
  endsAt: '2027-02-14T15:00:00Z',
  free: false,
  priceNote: '0–23 €',
  venueId: 'tprek:20861',
  url: 'https://kiasma.fi/',
  imageUrl: 'https://api.hel.fi/linkedevents/media/images/show.jpg',
  imageCredit: 'Kansallisgalleria',
  texts: { fi: { title: `Suomi ${id}`, description: '' } },
  ...over,
});

const concertToday = event('concertToday', {
  kind: 'concert',
  venueId: 'tprek:20633',
  startsAt: '2027-01-10T17:00:00Z',
  endsAt: '2027-01-10T19:00:00Z',
});

const concertFuture = event('concertFuture', {
  kind: 'concert',
  venueId: 'tprek:20633',
  startsAt: '2027-01-13T17:00:00Z',
  endsAt: '2027-01-13T19:00:00Z',
});

beforeEach(() => {
  jest.useFakeTimers({ now: NOW });
  setLanguage('fr');
});
afterEach(() => jest.useRealTimers());

function EventCount({ city }: { city: CityId }) {
  const events = useCityEvents(city);
  return <Text>{events.length}</Text>;
}

test('a destination without an event pack does not inherit the Helsinki programme', async () => {
  await render(<EventCount city="porvoo" />);
  expect(screen.getByText('0')).toBeTruthy();
});

test('a destination without an event pack gets its own title and source', async () => {
  await render(<CityEventsSection city="porvoo" events={[]} />);
  expect(screen.getByText("Aujourd'hui à Porvoo")).toBeTruthy();
  expect(screen.queryByText(/Helsinki/)).toBeNull();
});

test('only events active on the current day in the city timezone are shown', () => {
  const overToday = event('overToday', {
    kind: 'concert',
    startsAt: '2027-01-10T07:00:00Z',
    endsAt: '2027-01-10T08:00:00Z',
  });
  const openingLater = event('openingLater', {
    startsAt: '2027-01-12T07:00:00Z',
    endsAt: '2027-03-01T15:00:00Z',
  });
  expect(isEventActiveToday(event('openNow'), NOW)).toBe(true);
  expect(isEventActiveToday(concertToday, NOW)).toBe(true);
  expect(isEventActiveToday(overToday, NOW)).toBe(false);
  expect(isEventActiveToday(concertFuture, NOW)).toBe(false);
  expect(isEventActiveToday(openingLater, NOW)).toBe(false);

  const neighbour = event('amos', { venueId: 'tprek:55959' });
  const ids = eventsAtPlace(
    [event('on'), overToday, openingLater, neighbour, concertFuture],
    'hel-40',
    NOW,
  ).map((e) => e.id);
  expect(ids).toEqual(['on']);
  expect(eventsAtPlace([event('on')], 'par-0', NOW)).toEqual([]);
});

test('open exhibitions active today are ordered soonest to close first', () => {
  const list = [
    event('futureExcluded', { startsAt: '2027-01-12T07:00:00Z' }),
    event('long', { endsAt: '2030-12-31T15:00:00Z' }),
    event('soon', { endsAt: '2027-01-17T15:00:00Z' }),
  ];
  expect(currentEvents(list, 'exhibition', NOW).map((e) => e.id)).toEqual(['soon', 'long']);
});

test('dates read naturally, in Helsinki time', () => {
  expect(eventDateLine(concertFuture, NOW)).toBe('mer. 13 janv., 19:00');
  expect(eventDateLine(event('a'), NOW)).toBe("Jusqu'au 14 févr.");
  expect(eventDateLine(event('b', { endsAt: '2030-12-31T15:00:00Z' }), NOW)).toBe("Toute l'année");
});

test('a Finnish phone reads Finnish, a French one the English text', () => {
  expect(eventText(event('a')).title).toBe('English a');
  setLanguage('fi');
  expect(eventText(event('a')).title).toBe('Suomi a');
});

test('Explorer lists all annual feasts including Lux Helsinki, while the map only shows active ones', () => {
  const feasts = upcomingFeasts(NOW);
  expect(feasts).toHaveLength(9);
  expect(feasts.slice(0, 5).map((feast) => [feast.id, feastDateLine(feast, NOW)])).toEqual([
    ['lux', 'Du 6 janv. au 10 janv.'],
    ['vappu', 'Du 30 avr. au 1 mai'],
    ['hanami', 'Mai, date à confirmer'],
    ['helsinkiDay', '12 juin'],
    ['juhannus', 'Du 25 juin au 26 juin'],
  ]);

  // On 10 Jan, Lux Helsinki is active and puts its 3 light-trail stops on the map.
  expect(activeFeasts(NOW).map((f) => f.id)).toEqual(['lux']);
  const luxVenues = eventVenues([], NOW, 'helsinki');
  expect(luxVenues.map((v) => v.name)).toEqual([
    '1/3 · Place du Sénat',
    '2/3 · Esplanadi',
    '3/3 · Kansalaistori & Oodi',
  ]);

  // On an ordinary day (20 March), no feast is active on the map.
  expect(activeFeasts(QUIET_DAY)).toEqual([]);
  expect(eventVenues([], QUIET_DAY, 'helsinki')).toEqual([]);
});

test('Vappu only lights up its ordered place-then-park POIs on 30 April and 1 May', () => {
  const vappuEve = new Date(2027, 3, 30, 18);
  expect(feastsAtPlace('hel-51', QUIET_DAY)).toEqual([]);
  expect(feastsAtPlace('hel-51', new Date(2027, 3, 10, 12))).toEqual([]);
  expect(feastsAtPlace('hel-34', vappuEve).map((f) => f.id)).toEqual(['vappu']);
  expect(feastsAtPlace('hel-51', new Date(2027, 4, 1, 14)).map((f) => f.id)).toEqual(['vappu']);
  expect(feastsAtPlace('hel-51', new Date(2027, 4, 2, 12))).toEqual([]);

  const vappuStops = eventVenues([], vappuEve, 'helsinki');
  expect(vappuStops.map((v) => v.name)).toEqual([
    '1/2 · Havis Amanda (Place du Marché)',
    '2/2 · Parc de Kaivopuisto',
  ]);
  expect(placesWithEvents([], vappuEve, 'helsinki')).toEqual(['hel-34', 'hel-51']);
});

test('a collected event with image metadata is accepted, and broken texts are refused', () => {
  expect(parseEvents({ events: [event('a')] })).toHaveLength(1);
  expect(parseEvents({ events: [{ ...event('a'), texts: { fi: 'x' } }] })).toBeNull();
});

test('the card of a place lists two events with photographer credit, then the others on demand', async () => {
  const events = ['a', 'b', 'c'].map((id) => event(id));
  await render(<PlaceEvents placeId="hel-40" events={events} />);
  expect(screen.getAllByText('© Kansallisgalleria').length).toBeGreaterThan(0);
  expect(screen.queryByText(/English c/)).toBeNull();
  await fireEvent.press(screen.getByText('Voir 1 de plus'));
  expect(screen.getByText(/English c/)).toBeTruthy();
});

test('the city section switches from exhibitions to concerts and lists all annual feasts in Explorer', async () => {
  await render(<CityEventsSection city="helsinki" events={[event('a'), concertToday]} />);
  expect(screen.getByText(/English a/)).toBeTruthy();
  expect(screen.getByText('Lux Helsinki')).toBeTruthy();
  expect(screen.getByText('Vappu')).toBeTruthy();
  expect(screen.getByText('Sainte-Lucie')).toBeTruthy();
  await fireEvent.press(screen.getByText('CONCERTS'));
  expect(screen.getByText(/English concertToday/)).toBeTruthy();
  expect(screen.queryByText(/English a/)).toBeNull();
});

test('the map only adds venues with an active event today, excluding future concerts', () => {
  const everywhere = event('citywide', { venueId: 'matko:732' });
  const list = [event('kiasma'), concertToday, concertFuture, everywhere];
  const venues = eventVenues(list, QUIET_DAY, 'helsinki');
  // On 20 March (QUIET_DAY), `kiasma` ended 14 Feb and concerts were in Jan -> empty.
  expect(venues).toEqual([]);

  // On 10 Jan (NOW), concertToday + Lux stops show, concertFuture (13 Jan) does not.
  const todayVenues = eventVenues(list, NOW, 'helsinki');
  const musicVenue = todayVenues.find((v) => v.id === 'tprek:20633');
  expect(musicVenue?.events.map((e) => e.id)).toEqual(['concertToday']);
  expect(placesWithEvents(list, NOW, 'helsinki')).toEqual(['hel-40']);
});

test('the card of a venue or active feast stop shows its programme and closes', async () => {
  const onClose = jest.fn();
  const venues = eventVenues([{ ...concertToday, placeName: 'Musiikkitalo' }], NOW, 'helsinki');
  await render(<EventVenueCard venue={venues[0]!} onClose={onClose} />);
  expect(screen.getByText('Musiikkitalo')).toBeTruthy();
  expect(screen.getByText(/dim. 10 janv., 19:00/)).toBeTruthy();
  await fireEvent.press(screen.getByLabelText('Fermer'));
  expect(onClose).toHaveBeenCalled();

  const luxStop = venues.find((v) => v.id === 'feast:lux:senate')!;
  await render(<EventVenueCard venue={luxStop} onClose={onClose} />);
  expect(screen.getByText(/1\/3 · Place du Sénat/)).toBeTruthy();
});

test('shipped Helsinki and Paris event snapshots are valid and populate guide museums on active days', () => {
  expect(parseEvents({ events: helsinkiEvents })).toHaveLength(helsinkiEvents.length);
  expect(helsinkiEvents.some((e) => Boolean((e as DetourEvent).imageUrl))).toBe(true);
  expect(
    ['hel-39', 'hel-40', 'hel-41', 'hel-50'].some(
      (id) => eventsAtPlace(helsinkiEvents, id, NOW).length > 0,
    ),
  ).toBe(true);
  expect(parseEvents({ events: parisEvents })).toHaveLength(parisEvents.length);
  expect(new Set(parisEvents.map((e) => e.id)).size).toBe(parisEvents.length);
  for (const place of ['par-7', 'par-8', 'par-9', 'par-10']) {
    expect([place, eventsAtPlace(parisEvents, place, NOW).length > 0]).toEqual([place, true]);
  }
  // Grandes Serres exhibition opens in February 2027: hidden on 10 Jan, active on 10 Feb.
  expect(eventsAtPlace(parisEvents, 'par-17', NOW)).toEqual([]);
  expect(eventsAtPlace(parisEvents, 'par-17', new Date(2027, 1, 10, 12)).length).toBeGreaterThan(0);
});

test('a Paris concert active today reads in Paris time, and the section has no Helsinki feast', async () => {
  const many = Array.from({ length: 30 }, (_, i) =>
    event(`jazz${i}`, {
      ...concertToday,
      id: `jazz${i}`,
      title: `Jazz ${i}.`,
      venueId: 'paris:trianon',
    }),
  );
  expect(eventDateLine(many[0]!, NOW)).toBe('dim. 10 janv., 18:00');
  await render(<CityEventsSection city="paris" events={many} />);
  expect(screen.getByText("Aujourd'hui à Paris")).toBeTruthy();
  expect(screen.queryByText('Vappu')).toBeNull();
  await fireEvent.press(screen.getByText('CONCERTS'));
  await fireEvent.press(screen.getByText('Voir 20 de plus'));
  expect(screen.getByText('Voir 7 de plus')).toBeTruthy();
});
