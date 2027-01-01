import type { CollectedKind, DetourEvent } from '@discover/shared';

import { currentLanguage, dateLocale } from '@/lib/i18n/language';
import { t } from '@/lib/i18n/t';

import type { Feast } from './feasts';

// The guide places that are venues of the city's register. Ids rather than names or distances:
// Amos Rex and Kiasma are 200 m apart, and the City Museum hosts Children's Town.
const PLACE_VENUES: Readonly<Record<string, readonly string[]>> = {
  'hel-39': ['tprek:55959'],
  'hel-40': ['tprek:20861', 'tprek:56341'],
  'hel-41': ['tprek:20444'],
  'hel-46': ['tprek:7418'],
  'hel-47': ['tprek:21006'],
  'hel-50': ['tprek:8663'],
  'par-7': ['paris:musee-du-louvre'],
  'par-8': ['paris:musee-d-orsay'],
  'par-9': ['paris:musee-de-l-orangerie'],
  'par-10': ['paris:musee-carnavalet'],
  'par-17': ['paris:grandes-serres-du-jardin-des-plantes'],
};

const timeZoneOf = (event: DetourEvent): string =>
  event.venueId?.startsWith('paris:') ? 'Europe/Paris' : 'Europe/Helsinki';
const DAY_MS = 86_400_000;
// Ends further away than this: a permanent collection, its end date means nothing to a visitor.
const LONG_RUN_MS = 300 * DAY_MS;

const endOf = (event: DetourEvent): number => Date.parse(event.endsAt ?? event.startsAt);
const startOf = (event: DetourEvent): number => Date.parse(event.startsAt);

// Concerts by date. Exhibitions: the open ones first, the soonest to close on top, then the next ones.
export function currentEvents(
  events: readonly DetourEvent[],
  kind: CollectedKind,
  now: Date,
): DetourEvent[] {
  const time = now.getTime();
  const rank = (event: DetourEvent) => (startOf(event) <= time ? endOf(event) : startOf(event));
  const open = (event: DetourEvent) => kind === 'exhibition' && startOf(event) <= time;
  return events
    .filter((event) => event.venueId && event.kind === kind && endOf(event) >= time)
    .sort((a, b) => Number(open(b)) - Number(open(a)) || rank(a) - rank(b));
}

export function eventsAtPlace(
  events: readonly DetourEvent[],
  placeId: string,
  now: Date,
): DetourEvent[] {
  const venues = PLACE_VENUES[placeId] ?? [];
  const here = events.filter((event) => event.venueId && venues.includes(event.venueId));
  return [...currentEvents(here, 'concert', now), ...currentEvents(here, 'exhibition', now)];
}

// The guide places with something on: they get a badge on the map.
export function placesWithEvents(events: readonly DetourEvent[], now: Date): string[] {
  return Object.keys(PLACE_VENUES).filter((id) => eventsAtPlace(soon(events, now), id, now).length);
}

export interface EventVenue {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  events: DetourEvent[];
}

// "Helsinki" as a whole (festivals spread over the city): its point is not a place to go to.
const WHOLE_CITY = 'matko:732';
const MAP_DAYS = 30;

const soon = (events: readonly DetourEvent[], now: Date): DetourEvent[] =>
  events.filter((event) => startOf(event) <= now.getTime() + MAP_DAYS * DAY_MS);

// The venues to add on the map: something on in the coming month, and not already a guide place.
export function eventVenues(events: readonly DetourEvent[], now: Date): EventVenue[] {
  const known = new Set([WHOLE_CITY, ...Object.values(PLACE_VENUES).flat()]);
  const venues = new Map<string, EventVenue>();
  const list = soon(events, now);
  for (const event of [
    ...currentEvents(list, 'concert', now),
    ...currentEvents(list, 'exhibition', now),
  ]) {
    const id = event.venueId;
    if (!id || known.has(id)) continue;
    const venue = venues.get(id);
    if (venue) venue.events.push(event);
    else {
      const { placeName: name, latitude, longitude } = event;
      venues.set(id, { id, name, latitude, longitude, events: [event] });
    }
  }
  return [...venues.values()];
}

// Helsinki has no French: a French phone reads English, then Finnish. Paris only has French.
export function eventText(event: DetourEvent): { title: string; description: string } {
  const language = currentLanguage();
  const own = language === 'fr' ? undefined : event.texts?.[language];
  return own ?? { title: event.title, description: event.description };
}

const day = (time: number, withYear: boolean, timeZone?: string): string =>
  new Date(time).toLocaleDateString(dateLocale(), {
    day: 'numeric',
    month: 'short',
    ...(withYear ? { year: 'numeric' } : {}),
    ...(timeZone ? { timeZone } : {}),
  });

// Always in the time of the city, also for someone preparing the trip from another country.
export function eventDateLine(event: DetourEvent, now: Date): string {
  const start = startOf(event);
  const end = endOf(event);
  const timeZone = timeZoneOf(event);
  const shortDay = (time: number) =>
    day(time, new Date(time).getFullYear() !== now.getFullYear(), timeZone);
  if (end - start < DAY_MS) {
    const date = new Date(start);
    const weekday = date.toLocaleDateString(dateLocale(), {
      weekday: 'short',
      timeZone,
    });
    const time = date.toLocaleTimeString(dateLocale(), {
      hour: '2-digit',
      minute: '2-digit',
      timeZone,
    });
    return `${weekday} ${shortDay(start)}, ${time}`;
  }
  if (start > now.getTime()) {
    return t('events.fromTo', { from: shortDay(start), to: shortDay(end) });
  }
  return end - now.getTime() > LONG_RUN_MS
    ? t('events.longRun')
    : t('events.until', { date: shortDay(end) });
}

export function feastDateLine(feast: Feast, now: Date): string {
  const withYear = feast.from.getFullYear() !== now.getFullYear();
  if (feast.approximate) {
    const month = feast.from.toLocaleDateString(dateLocale(), {
      month: 'long',
      ...(withYear ? { year: 'numeric' } : {}),
    });
    return t('events.approximate', { month: month.charAt(0).toUpperCase() + month.slice(1) });
  }
  const from = day(feast.from.getTime(), withYear);
  return feast.from.getTime() === feast.to.getTime()
    ? from
    : t('events.fromTo', { from, to: day(feast.to.getTime(), withYear) });
}
