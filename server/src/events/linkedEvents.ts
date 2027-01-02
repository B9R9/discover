import {
  EVENT_LANGUAGES,
  type CollectedKind,
  type DetourEvent,
  type EventLanguage,
  type EventTexts,
} from '@discover/shared';

// Open API of the City of Helsinki, data under CC BY 4.0. Images are kept only when their licence
// explicitly allows presenting the event (`cc_by` or `event_only`), with photographer credit.
const API = 'https://api.hel.fi/linkedevents/v1/event/';
const USER_AGENT = 'Detour/0.1 (+https://github.com/B9R9/discover)';
const EXHIBITIONS = 'yso:p5121';
const CONCERTS = 'yso:p11185';
const DAYS_AHEAD = 90;
const DAY_MS = 86_400_000;
// A guided tour or a workshop is often tagged "exhibition": a real one lasts more than a day.
const MIN_EXHIBITION_MS = 1.5 * DAY_MS;
// A longer "concert" is a weekly series, whose dates the range would hide.
const MAX_CONCERT_MS = 31 * DAY_MS;
// Playgrounds, family houses, senior and community centres: neighbourhood life, not for a visitor.
const LOCAL_VENUES = /leikkipuisto|perhetalo|senior|palvelukeskus|yhteisötalo|asukastalo/i;

export interface CollectedEvent {
  externalId: string;
  kind: CollectedKind;
  title: string;
  description: string;
  texts: EventTexts;
  placeName: string;
  venueId: string;
  area: string;
  latitude: number;
  longitude: number;
  startsAt: string;
  endsAt: string;
  free: boolean;
  priceNote: string;
  url: string;
  imageUrl: string;
  imageCredit: string;
}

type Json = Record<string, unknown>;

const isRecord = (value: unknown): value is Json => typeof value === 'object' && value !== null;
const list = (value: unknown): Json[] => (Array.isArray(value) ? value.filter(isRecord) : []);

function clean(value: unknown, max: number): string {
  if (typeof value !== 'string') return '';
  const text = value
    .replace(/<[^>]*>/g, ' ')
    .replace(/\u00ad/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}

function translated(value: unknown, max: number): Partial<Record<EventLanguage, string>> {
  const out: Partial<Record<EventLanguage, string>> = {};
  if (!isRecord(value)) return out;
  for (const language of EVENT_LANGUAGES) {
    const text = clean(value[language], max);
    if (text) out[language] = text;
  }
  return out;
}

const first = (texts: Partial<Record<EventLanguage, string>>): string =>
  texts.en ?? texts.fi ?? texts.sv ?? '';

const isWebLink = (value: string): boolean => /^https?:\/\//.test(value) && value.length <= 500;

function readTexts(raw: Json): EventTexts {
  const titles = translated(raw.name, 120);
  const descriptions = translated(raw.short_description, 400);
  const texts: EventTexts = {};
  for (const language of EVENT_LANGUAGES) {
    const title = titles[language];
    if (title) texts[language] = { title, description: descriptions[language] ?? '' };
  }
  return texts;
}

function readKind(raw: Json, durationMs: number): CollectedKind | null {
  const keywords = list(raw.keywords).map((keyword) => keyword.id);
  if (keywords.includes(EXHIBITIONS) && durationMs >= MIN_EXHIBITION_MS) return 'exhibition';
  if (keywords.includes(CONCERTS) && durationMs <= MAX_CONCERT_MS) return 'concert';
  return null;
}

// "0–23 €" is a price; the field also holds links to the ticket shop.
function readPrice(raw: Json): { free: boolean; priceNote: string } {
  const offers = list(raw.offers);
  const free = offers.length > 0 && offers.every((offer) => offer.is_free === true);
  const price = first(translated(offers.find((offer) => !offer.is_free)?.price, 80));
  return { free, priceNote: price.includes('://') ? '' : price };
}

const PERMITTED_IMAGE_LICENSES = new Set(['cc_by', 'event_only']);

function readImage(raw: Json): { imageUrl: string; imageCredit: string } {
  for (const image of list(raw.images)) {
    const url = typeof image.url === 'string' ? image.url.trim() : '';
    const license = typeof image.license === 'string' ? image.license : '';
    if (isWebLink(url) && PERMITTED_IMAGE_LICENSES.has(license)) {
      return { imageUrl: url, imageCredit: clean(image.photographer_name, 160) };
    }
  }
  return { imageUrl: '', imageCredit: '' };
}

// One event of the API, or null when it is not an exhibition or a concert worth showing.
export function parseLinkedEvent(raw: Json): CollectedEvent | null {
  const { id, start_time: start, end_time: end, location } = raw;
  if (raw.deleted === true || raw.event_status === 'EventCancelled') return null;
  if (raw.event_status === 'EventPostponed') return null;
  if (typeof id !== 'string' || typeof start !== 'string' || !isRecord(location)) return null;
  const endsAt = typeof end === 'string' ? end : start;
  const duration = Date.parse(endsAt) - Date.parse(start);
  const kind = duration >= 0 ? readKind(raw, duration) : null;
  const point = isRecord(location.position) ? location.position.coordinates : null;
  const names = translated(location.name, 120);
  const texts = readTexts(raw);
  const main = texts.en ?? texts.fi ?? texts.sv;
  if (!kind || !main || !first(names) || typeof location.id !== 'string') return null;
  if (LOCAL_VENUES.test(names.fi ?? '') || !Array.isArray(point)) return null;
  const [longitude, latitude] = point as unknown[];
  if (typeof longitude !== 'number' || typeof latitude !== 'number') return null;
  const neighborhood = list(location.divisions).find((area) => area.type === 'neighborhood');
  const link = first(translated(raw.info_url, 2000));
  return {
    externalId: id,
    kind,
    title: main.title,
    description: main.description,
    texts,
    placeName: first(names),
    venueId: location.id,
    area: translated(neighborhood?.name, 80).fi ?? '',
    latitude,
    longitude,
    startsAt: start,
    endsAt,
    ...readPrice(raw),
    url: isWebLink(link) ? link : '',
    ...readImage(raw),
  };
}

export function toDetourEvent(event: CollectedEvent): DetourEvent {
  return {
    id: event.externalId,
    title: event.title,
    kind: event.kind,
    theme: '',
    description: event.description,
    placeName: event.placeName,
    area: event.area,
    latitude: event.latitude,
    longitude: event.longitude,
    startsAt: event.startsAt,
    endsAt: event.endsAt,
    free: event.free,
    priceNote: event.priceNote,
    venueId: event.venueId,
    url: event.url,
    ...(event.imageUrl ? { imageUrl: event.imageUrl } : {}),
    ...(event.imageCredit ? { imageCredit: event.imageCredit } : {}),
    texts: event.texts,
  };
}

const parentId = (raw: Json): string | null =>
  isRecord(raw.super_event) && typeof raw.super_event['@id'] === 'string'
    ? raw.super_event['@id']
    : null;

// Some organisers publish one event per language: same venue, same hours, one language each.
function mergeLanguages(events: readonly CollectedEvent[]): CollectedEvent[] {
  const out: CollectedEvent[] = [];
  for (const event of events) {
    const languages = Object.keys(event.texts);
    const at = out.findIndex(
      (other) =>
        languages.length === 1 &&
        other.venueId === event.venueId &&
        other.startsAt === event.startsAt &&
        other.endsAt === event.endsAt &&
        !languages.some((language) => language in other.texts),
    );
    const twin = out[at];
    if (!twin) {
      out.push(event);
      continue;
    }
    const texts = { ...twin.texts, ...event.texts };
    out[at] = { ...twin, ...(texts.en ?? {}), texts };
  }
  return out;
}

// The API gives a series and each of its dates. An exhibition is shown once, over its whole period;
// a concert is shown on each of its dates.
export function selectEvents(rows: readonly Json[]): CollectedEvent[] {
  const parsed = rows.flatMap((raw) => {
    const event = parseLinkedEvent(raw);
    return event ? [{ event, self: raw['@id'], parent: parentId(raw) }] : [];
  });
  const exhibitions = new Set(
    parsed.filter(({ event }) => event.kind === 'exhibition').map(({ self }) => self),
  );
  const datedSeries = new Set(
    parsed.filter(({ event }) => event.kind === 'concert').map(({ parent }) => parent),
  );
  const kept = parsed
    .filter(({ event, self, parent }) =>
      event.kind === 'exhibition'
        ? !(parent && exhibitions.has(parent))
        : !(typeof self === 'string' && datedSeries.has(self)),
    )
    .map(({ event }) => event);
  return mergeLanguages(kept);
}

// Every exhibition and concert of the next three months, page after page. Any failure stops the job:
// a partial list would delete good events.
export async function fetchLinkedEvents(now: Date, fetchFn: typeof fetch = fetch): Promise<Json[]> {
  const params = new URLSearchParams({
    start: now.toISOString().slice(0, 10),
    end: new Date(now.getTime() + DAYS_AHEAD * DAY_MS).toISOString().slice(0, 10),
    division: 'helsinki',
    keyword: `${EXHIBITIONS},${CONCERTS}`,
    include: 'location,keywords',
    sort: 'start_time',
    page_size: '100',
  });
  const rows: Json[] = [];
  let next: string | null = `${API}?${params}`;
  while (next) {
    const response: Response = await fetchFn(next, {
      headers: { 'user-agent': USER_AGENT },
      signal: AbortSignal.timeout(60_000),
    });
    if (!response.ok) throw new Error(`Linked Events answered ${response.status}`);
    const body: unknown = await response.json();
    if (!isRecord(body) || !Array.isArray(body.data) || !isRecord(body.meta)) {
      throw new Error('Linked Events: unexpected reply');
    }
    rows.push(...list(body.data));
    const link: unknown = body.meta.next;
    next = typeof link === 'string' && link.startsWith(API) ? link : null;
  }
  return rows;
}
