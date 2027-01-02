import type { CityId } from '@/features/city/cities';
import type { TranslationKey } from '@/lib/i18n/t';

export type FeastId =
  | 'lux'
  | 'newYear'
  | 'vappu'
  | 'hanami'
  | 'helsinkiDay'
  | 'juhannus'
  | 'artsNight'
  | 'independence'
  | 'lucia';

export interface FeastStep {
  id: string;
  order: number;
  name: TranslationKey;
  note: TranslationKey;
  latitude: number;
  longitude: number;
  // Guide place id when this step sits directly on an existing guide place.
  placeId?: string;
}

interface FeastRule {
  id: FeastId;
  // First and last day in a given year, as local dates in Helsinki.
  days: (year: number) => [Date, Date];
  // The organisers announce the day late: only the month is shown in Explorer, never on the map.
  approximate?: boolean;
  // Guide places where it happens.
  placeIds?: readonly string[];
  // Ordered route of places/spots to visit on the map while the feast is active.
  steps?: readonly FeastStep[];
}

export interface Feast {
  id: FeastId;
  name: TranslationKey;
  text: TranslationKey;
  from: Date;
  to: Date;
  approximate: boolean;
  placeIds: readonly string[];
  steps: readonly FeastStep[];
}

const fixed =
  (month: number, day: number) =>
  (year: number): [Date, Date] => [new Date(year, month - 1, day), new Date(year, month - 1, day)];

const wholeMonth =
  (month: number) =>
  (year: number): [Date, Date] => [new Date(year, month - 1, 1), new Date(year, month, 0)];

// Lux Helsinki lights up the city for five evenings around Epiphany (Wednesday to Sunday).
function luxHelsinki(year: number): [Date, Date] {
  const jan4Day = new Date(year, 0, 4).getDay();
  const wednesday = 4 + ((3 - jan4Day + 7) % 7);
  return [new Date(year, 0, wednesday), new Date(year, 0, wednesday + 4)];
}

// Midsummer Eve is the Friday between 19 and 25 June, Midsummer Day the Saturday after.
function juhannus(year: number): [Date, Date] {
  const friday = 19 + ((5 - new Date(year, 5, 19).getDay() + 7) % 7);
  return [new Date(year, 5, friday), new Date(year, 5, friday + 1)];
}

// Rules rather than hardcoded single years, so the calendar never runs out.
// Coordinates come from the City of Helsinki register / guide.json.
const RULES: readonly FeastRule[] = [
  {
    id: 'lux',
    days: luxHelsinki,
    steps: [
      {
        id: 'feast:lux:senate',
        order: 1,
        name: 'feast.lux.step1.name',
        note: 'feast.lux.step1.note',
        latitude: 60.1695,
        longitude: 24.9522,
      },
      {
        id: 'feast:lux:esplanadi',
        order: 2,
        name: 'feast.lux.step2.name',
        note: 'feast.lux.step2.note',
        latitude: 60.1676,
        longitude: 24.9477,
      },
      {
        id: 'feast:lux:kansalaistori',
        order: 3,
        name: 'feast.lux.step3.name',
        note: 'feast.lux.step3.note',
        latitude: 60.17397,
        longitude: 24.93816,
      },
    ],
  },
  {
    id: 'vappu',
    days: (y) => [new Date(y, 3, 30), new Date(y, 4, 1)],
    placeIds: ['hel-34', 'hel-51'],
    steps: [
      {
        id: 'feast:vappu:amanda',
        order: 1,
        name: 'feast.vappu.step1.name',
        note: 'feast.vappu.step1.note',
        latitude: 60.16758,
        longitude: 24.95136,
        placeId: 'hel-34',
      },
      {
        id: 'feast:vappu:kaivopuisto',
        order: 2,
        name: 'feast.vappu.step2.name',
        note: 'feast.vappu.step2.note',
        latitude: 60.15685,
        longitude: 24.95669,
        placeId: 'hel-51',
      },
    ],
  },
  {
    id: 'hanami',
    days: wholeMonth(5),
    approximate: true,
    placeIds: ['hel-103'],
  },
  {
    id: 'helsinkiDay',
    days: fixed(6, 12),
    placeIds: ['hel-34'],
    steps: [
      {
        id: 'feast:helsinkiDay:esplanadi',
        order: 1,
        name: 'feast.helsinkiDay.step1.name',
        note: 'feast.helsinkiDay.step1.note',
        latitude: 60.16751,
        longitude: 24.9547,
        placeId: 'hel-34',
      },
      {
        id: 'feast:helsinkiDay:kansalaistori',
        order: 2,
        name: 'feast.helsinkiDay.step2.name',
        note: 'feast.helsinkiDay.step2.note',
        latitude: 60.17397,
        longitude: 24.93816,
      },
    ],
  },
  {
    id: 'juhannus',
    days: juhannus,
    steps: [
      {
        id: 'feast:juhannus:seurasaari',
        order: 1,
        name: 'feast.juhannus.step1.name',
        note: 'feast.juhannus.step1.note',
        latitude: 60.1835,
        longitude: 24.8842,
      },
    ],
  },
  { id: 'artsNight', days: wholeMonth(8), approximate: true },
  {
    id: 'independence',
    days: fixed(12, 6),
    steps: [
      {
        id: 'feast:independence:senate',
        order: 1,
        name: 'feast.independence.step1.name',
        note: 'feast.independence.step1.note',
        latitude: 60.1695,
        longitude: 24.9522,
      },
    ],
  },
  {
    id: 'lucia',
    days: fixed(12, 13),
    steps: [
      {
        id: 'feast:lucia:cathedral',
        order: 1,
        name: 'feast.lucia.step1.name',
        note: 'feast.lucia.step1.note',
        latitude: 60.1698,
        longitude: 24.9522,
      },
    ],
  },
  {
    id: 'newYear',
    days: fixed(12, 31),
    steps: [
      {
        id: 'feast:newYear:kansalaistori',
        order: 1,
        name: 'feast.newYear.step1.name',
        note: 'feast.newYear.step1.note',
        latitude: 60.17397,
        longitude: 24.93816,
      },
    ],
  },
];

function helsinkiDayTuple(now: Date): [number, number, number] {
  const formatted = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Europe/Helsinki',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
  const [y, m, d] = formatted.split('-').map(Number);
  return [y!, m!, d!];
}

function toFeast(rule: FeastRule, year: number): Feast {
  const [from, to] = rule.days(year);
  return {
    id: rule.id,
    name: `feast.${rule.id}.name`,
    text: `feast.${rule.id}.text`,
    from,
    to,
    approximate: rule.approximate ?? false,
    placeIds: rule.placeIds ?? [],
    steps: rule.steps ?? [],
  };
}

// Every annual feast in chronological order (next occurrence of each), for Explorer.
export function upcomingFeasts(now: Date): Feast[] {
  const [y, m, d] = helsinkiDayTuple(now);
  const today = new Date(y, m - 1, d);
  const all = [y, y + 1]
    .flatMap((year) => RULES.map((rule) => toFeast(rule, year)))
    .filter((feast) => feast.to >= today)
    .sort((a, b) => a.from.getTime() - b.from.getTime());
  const seen = new Set<FeastId>();
  return all.filter((feast) => !seen.has(feast.id) && Boolean(seen.add(feast.id)));
}

// True only on the confirmed active days of the feast (approximate month-long entries stay off the map).
export function isFeastActive(feast: Feast, now: Date): boolean {
  if (feast.approximate) return false;
  const [y, m, d] = helsinkiDayTuple(now);
  const today = new Date(y, m - 1, d).getTime();
  return feast.from.getTime() <= today && today <= feast.to.getTime();
}

// Only the feasts active today in the selected city: shown on the map with their step POIs.
export function activeFeasts(now: Date, city: CityId = 'helsinki'): Feast[] {
  if (city !== 'helsinki') return [];
  return upcomingFeasts(now).filter((feast) => isFeastActive(feast, now));
}

// On the card of a place (and map badge), only a feast active today is shown.
export function feastsAtPlace(placeId: string, now: Date): Feast[] {
  return activeFeasts(now).filter(
    (feast) =>
      feast.placeIds.includes(placeId) || feast.steps.some((step) => step.placeId === placeId),
  );
}
