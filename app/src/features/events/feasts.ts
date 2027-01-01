import type { TranslationKey } from '@/lib/i18n/t';

export type FeastId =
  | 'newYear'
  | 'vappu'
  | 'hanami'
  | 'helsinkiDay'
  | 'juhannus'
  | 'artsNight'
  | 'independence'
  | 'lucia';

interface FeastRule {
  id: FeastId;
  // First and last day in a given year, as local dates.
  days: (year: number) => [Date, Date];
  // The organisers announce the day late: only the month is shown.
  approximate?: boolean;
  // Guide places where it happens.
  placeIds?: readonly string[];
}

export interface Feast {
  id: FeastId;
  name: TranslationKey;
  text: TranslationKey;
  from: Date;
  to: Date;
  approximate: boolean;
  placeIds: readonly string[];
}

const DAY_MS = 86_400_000;

const fixed =
  (month: number, day: number) =>
  (year: number): [Date, Date] => [new Date(year, month - 1, day), new Date(year, month - 1, day)];

const wholeMonth =
  (month: number) =>
  (year: number): [Date, Date] => [new Date(year, month - 1, 1), new Date(year, month, 0)];

// Midsummer Eve is the Friday between 19 and 25 June, Midsummer Day the Saturday after.
function juhannus(year: number): [Date, Date] {
  const friday = 19 + ((5 - new Date(year, 5, 19).getDay() + 7) % 7);
  return [new Date(year, 5, friday), new Date(year, 5, friday + 1)];
}

// Rules rather than dates, so the calendar never runs out.
const RULES: readonly FeastRule[] = [
  {
    id: 'vappu',
    days: (y) => [new Date(y, 3, 30), new Date(y, 4, 1)],
    placeIds: ['hel-34', 'hel-51'],
  },
  { id: 'hanami', days: wholeMonth(5), approximate: true },
  { id: 'helsinkiDay', days: fixed(6, 12) },
  { id: 'juhannus', days: juhannus },
  { id: 'artsNight', days: wholeMonth(8), approximate: true },
  { id: 'independence', days: fixed(12, 6) },
  { id: 'lucia', days: fixed(12, 13) },
  { id: 'newYear', days: fixed(12, 31) },
];

// The feasts not over yet, soonest first, this year and the next.
export function upcomingFeasts(now: Date): Feast[] {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return [now.getFullYear(), now.getFullYear() + 1]
    .flatMap((year) =>
      RULES.map(({ id, days, approximate = false, placeIds = [] }): Feast => {
        const [from, to] = days(year);
        return {
          id,
          name: `feast.${id}.name`,
          text: `feast.${id}.text`,
          from,
          to,
          approximate,
          placeIds,
        };
      }),
    )
    .filter((feast) => feast.to >= today)
    .sort((a, b) => a.from.getTime() - b.from.getTime());
}

const PLACE_NOTICE_DAYS = 30;

// On the card of a place, a feast shows up a month ahead.
export function feastsAtPlace(placeId: string, now: Date): Feast[] {
  const limit = now.getTime() + PLACE_NOTICE_DAYS * DAY_MS;
  return upcomingFeasts(now).filter(
    (feast) => feast.placeIds.includes(placeId) && feast.from.getTime() <= limit,
  );
}
