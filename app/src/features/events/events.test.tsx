import type { DetourEvent } from '@discover/shared';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { CityEventsSection } from '@/components/CityEventsSection';
import { EventVenueCard } from '@/components/EventVenueCard';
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
  placesWithEvents,
} from './cityEvents';
import { feastsAtPlace, upcomingFeasts } from './feasts';
import parisEvents from './parisEvents.json';

const NOW = new Date(2027, 0, 10, 12);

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
  texts: { fi: { title: `Suomi ${id}`, description: '' } },
  ...over,
});
const concert = event('concert', {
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

test('a place only shows the events of its own venues, not over yet', () => {
  const over = event('over', { endsAt: '2027-01-09T15:00:00Z' });
  const neighbour = event('amos', { venueId: 'tprek:55959' });
  const ids = eventsAtPlace([event('on'), over, neighbour, concert], 'hel-40', NOW).map(
    (e) => e.id,
  );
  expect(ids).toEqual(['on']);
  expect(eventsAtPlace([event('on')], 'par-0', NOW)).toEqual([]);
});

test('open exhibitions come first, the soonest to close on top', () => {
  const list = [
    event('next', { startsAt: '2027-01-12T07:00:00Z' }),
    event('long', { endsAt: '2030-12-31T15:00:00Z' }),
    event('soon', { endsAt: '2027-01-17T15:00:00Z' }),
  ];
  expect(currentEvents(list, 'exhibition', NOW).map((e) => e.id)).toEqual(['soon', 'long', 'next']);
});

test('dates read naturally, in Helsinki time', () => {
  expect(eventDateLine(concert, NOW)).toBe('mer. 13 janv., 19:00');
  expect(eventDateLine(event('a'), NOW)).toBe("Jusqu'au 14 févr.");
  expect(eventDateLine(event('b', { endsAt: '2030-12-31T15:00:00Z' }), NOW)).toBe("Toute l'année");
});

test('a Finnish phone reads Finnish, a French one the English text', () => {
  expect(eventText(event('a')).title).toBe('English a');
  setLanguage('fi');
  expect(eventText(event('a')).title).toBe('Suomi a');
});

test('the feast calendar follows its rules every year', () => {
  const feasts = upcomingFeasts(NOW);
  expect(feasts.slice(0, 4).map((feast) => [feast.id, feastDateLine(feast, NOW)])).toEqual([
    ['vappu', 'Du 30 avr. au 1 mai'],
    ['hanami', 'Mai, date à confirmer'],
    ['helsinkiDay', '12 juin'],
    ['juhannus', 'Du 25 juin au 26 juin'],
  ]);
  const juhannus = (year: number) =>
    upcomingFeasts(new Date(year, 5, 1))
      .find((feast) => feast.id === 'juhannus')
      ?.from.getDate();
  expect([2026, 2027, 2028, 2029].map(juhannus)).toEqual([19, 25, 23, 22]);
});

test('Vappu shows on Kaivopuisto a month ahead, until the evening of 1 May', () => {
  const on = (month: number, day: number) =>
    feastsAtPlace('hel-51', new Date(2027, month - 1, day, 20)).map((feast) => feast.id);
  expect(on(3, 20)).toEqual([]);
  expect(on(4, 10)).toEqual(['vappu']);
  expect(on(5, 1)).toEqual(['vappu']);
  expect(on(5, 2)).toEqual([]);
});

test('a collected event with broken texts is refused', () => {
  expect(parseEvents({ events: [event('a')] })).toHaveLength(1);
  expect(parseEvents({ events: [{ ...event('a'), texts: { fi: 'x' } }] })).toBeNull();
});

test('the card of a place lists two events, then the others on demand', async () => {
  const events = ['a', 'b', 'c'].map((id) => event(id));
  await render(<PlaceEvents placeId="hel-40" events={events} />);
  expect(screen.queryByText(/English c/)).toBeNull();
  await fireEvent.press(screen.getByText('Voir 1 de plus'));
  expect(screen.getByText(/English c/)).toBeTruthy();
});

test('the city section switches from exhibitions to concerts and shows the next feasts', async () => {
  await render(<CityEventsSection city="helsinki" events={[event('a'), concert]} />);
  expect(screen.getByText(/English a/)).toBeTruthy();
  expect(screen.getByText('Vappu')).toBeTruthy();
  await fireEvent.press(screen.getByText('CONCERTS'));
  expect(screen.getByText(/English concert/)).toBeTruthy();
  expect(screen.queryByText(/English a/)).toBeNull();
});

test('the map adds one marker per venue that is not a guide place, for the coming month', () => {
  const again = {
    ...concert,
    id: 'again',
    startsAt: '2027-01-20T17:00:00Z',
    endsAt: '2027-01-20T19:00:00Z',
  };
  const later = event('later', {
    venueId: 'tprek:1',
    startsAt: '2027-03-01T17:00:00Z',
    endsAt: '2027-04-01T19:00:00Z',
  });
  const everywhere = event('lux', { venueId: 'matko:732' });
  const list = [event('kiasma'), again, concert, later, everywhere];
  const venues = eventVenues(list, NOW);
  expect(venues.map((venue) => [venue.id, venue.events.map((e) => e.id)])).toEqual([
    ['tprek:20633', ['concert', 'again']],
  ]);
  expect(placesWithEvents(list, NOW)).toEqual(['hel-40']);
});

test('the card of a venue shows its programme and closes', async () => {
  const onClose = jest.fn();
  const [venue] = eventVenues([{ ...concert, placeName: 'Musiikkitalo' }], NOW);
  await render(<EventVenueCard venue={venue!} onClose={onClose} />);
  expect(screen.getByText('Musiikkitalo')).toBeTruthy();
  expect(screen.getByText(/mer. 13 janv., 19:00/)).toBeTruthy();
  await fireEvent.press(screen.getByLabelText('Fermer'));
  expect(onClose).toHaveBeenCalled();
});

test('the shipped events of Paris are valid and reach the museums of the guide', () => {
  expect(parseEvents({ events: parisEvents })).toHaveLength(parisEvents.length);
  expect(new Set(parisEvents.map((e) => e.id)).size).toBe(parisEvents.length);
  for (const place of ['par-7', 'par-8', 'par-9', 'par-10', 'par-17']) {
    expect([place, eventsAtPlace(parisEvents, place, NOW).length > 0]).toEqual([place, true]);
  }
});

test('a Paris concert reads in Paris time, and the section has no Helsinki feast', async () => {
  const many = Array.from({ length: 30 }, (_, i) =>
    event(`jazz${i}`, {
      ...concert,
      id: `jazz${i}`,
      title: `Jazz ${i}.`,
      venueId: 'paris:trianon',
    }),
  );
  expect(eventDateLine(many[0]!, NOW)).toBe('mer. 13 janv., 18:00');
  await render(<CityEventsSection city="paris" events={many} />);
  expect(screen.getByText('En ce moment à Paris')).toBeTruthy();
  expect(screen.queryByText('Vappu')).toBeNull();
  await fireEvent.press(screen.getByText('CONCERTS'));
  await fireEvent.press(screen.getByText('Voir 20 de plus'));
  expect(screen.getByText('Voir 7 de plus')).toBeTruthy();
});
