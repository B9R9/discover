import type { CollectedKind, DetourEvent } from '@discover/shared';

import { CITIES, type CityId } from '@/features/city/cities';
import { currentLanguage, dateLocale } from '@/lib/i18n/language';
import { t } from '@/lib/i18n/t';

import { activeFeasts, type Feast, type FeastStep } from './feasts';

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
const DEFAULT_DURATION_MS = 3 * 3_600_000;
// Ends further away than this: a permanent collection, its end date means nothing to a visitor.
const LONG_RUN_MS = 300 * DAY_MS;

const startOf = (event: DetourEvent): number => Date.parse(event.startsAt);
const endOf = (event: DetourEvent): number =>
  event.endsAt ? Date.parse(event.endsAt) : startOf(event) + DEFAULT_DURATION_MS;

function localDayString(timestamp: number, timeZone: string): string {
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(timestamp);
}

// True only when the event concerns the current calendar day in the city's timezone and is not over yet.
export function isEventActiveToday(
  event: DetourEvent,
  now: Date,
  timeZone = timeZoneOf(event),
): boolean {
  const time = now.getTime();
  if (endOf(event) < time) return false;
  return localDayString(startOf(event), timeZone) <= localDayString(time, timeZone);
}

// Active today only: open exhibitions soonest to close first, concerts of the day by start hour.
export function currentEvents(
  events: readonly DetourEvent[],
  kind: CollectedKind,
  now: Date,
  timeZone?: string,
): DetourEvent[] {
  const rank = (event: DetourEvent) => (kind === 'exhibition' ? endOf(event) : startOf(event));
  return events
    .filter(
      (event) => event.venueId && event.kind === kind && isEventActiveToday(event, now, timeZone),
    )
    .sort((a, b) => rank(a) - rank(b));
}

export function eventsAtPlace(
  events: readonly DetourEvent[],
  placeId: string,
  now: Date,
  timeZone?: string,
): DetourEvent[] {
  const venues = PLACE_VENUES[placeId] ?? [];
  const here = events.filter((event) => event.venueId && venues.includes(event.venueId));
  return [
    ...currentEvents(here, 'concert', now, timeZone),
    ...currentEvents(here, 'exhibition', now, timeZone),
  ];
}

// The guide places with an active event or an active feast today: they get a badge on the map.
export function placesWithEvents(
  events: readonly DetourEvent[],
  now: Date,
  city: CityId = 'helsinki',
): string[] {
  const activePlaceIds = new Set<string>();
  const timeZone = CITIES[city].timeZone;
  for (const id of Object.keys(PLACE_VENUES)) {
    if (eventsAtPlace(events, id, now, timeZone).length > 0) activePlaceIds.add(id);
  }
  for (const feast of activeFeasts(now, city)) {
    for (const id of feast.placeIds) activePlaceIds.add(id);
    for (const step of feast.steps) {
      if (step.placeId) activePlaceIds.add(step.placeId);
    }
  }
  return [...activePlaceIds];
}

export interface FeastVenueStop {
  feast: Feast;
  step: FeastStep;
  totalSteps: number;
}

export interface EventVenue {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  events: DetourEvent[];
  timeZone?: string;
  feastStop?: FeastVenueStop;
}

// "Helsinki" as a whole (festivals spread over the city): its point is not a place to go to.
const WHOLE_CITY = 'matko:732';

// The venues and active feast step POIs to add on the map today.
export function eventVenues(
  events: readonly DetourEvent[],
  now: Date,
  city: CityId = 'helsinki',
): EventVenue[] {
  const known = new Set([WHOLE_CITY, ...Object.values(PLACE_VENUES).flat()]);
  const venues = new Map<string, EventVenue>();
  const timeZone = CITIES[city].timeZone;
  for (const event of [
    ...currentEvents(events, 'concert', now, timeZone),
    ...currentEvents(events, 'exhibition', now, timeZone),
  ]) {
    const id = event.venueId;
    if (!id || known.has(id)) continue;
    const venue = venues.get(id);
    if (venue) venue.events.push(event);
    else {
      const { placeName: name, latitude, longitude } = event;
      venues.set(id, { id, name, latitude, longitude, events: [event], timeZone });
    }
  }
  for (const feast of activeFeasts(now, city)) {
    const totalSteps = feast.steps.length;
    for (const step of feast.steps) {
      const label = totalSteps > 1 ? `${step.order}/${totalSteps} · ${t(step.name)}` : t(step.name);
      venues.set(step.id, {
        id: step.id,
        name: label,
        latitude: step.latitude,
        longitude: step.longitude,
        events: [],
        timeZone,
        feastStop: { feast, step, totalSteps },
      });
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
export function eventDateLine(event: DetourEvent, now: Date, timeZone = timeZoneOf(event)): string {
  const start = startOf(event);
  const end = endOf(event);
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
