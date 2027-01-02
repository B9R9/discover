import type { DetourEvent } from '@discover/shared';

// "Que faire à Paris", the agenda of the City of Paris, under the ODbL: the source is named in the app.
// Images belong to their authors: we never collect them.
// Run by hand only: the robots.txt of the site keeps robots away from /api/, so no scheduled job
// without the agreement of the City.
const API =
  'https://opendata.paris.fr/api/explore/v2.1/catalog/datasets/que-faire-a-paris-/records';
const USER_AGENT = 'Detour/0.1 (+https://github.com/B9R9/discover)';
const FIELDS =
  'id,title,lead_text,date_start,date_end,occurrences,address_name,address_zipcode,lat_lon,price_type,price_detail,qfap_tags,url,cover_url,cover_credit';
const PAGE = 100;
const DAYS_AHEAD = 90;
const DAY_MS = 86_400_000;
const MIN_EXHIBITION_MS = 1.5 * DAY_MS;
// More dates than this is a residency or a weekly jam, which would drown the other concerts.
const MAX_CONCERT_DATES = 12;
// Neighbourhood life, not for a visitor.
const LOCAL_VENUES =
  /conservatoire|m[ée]diath[èe]que|biblioth[èe]que|mairie|centre (social|d.animation|paris)|seniors?\b|ehpad|h[ôo]pital|espace paris jeunes/i;
// "Place", "Rue d'Arcole": an address typed as a name, no venue to go to.
// The Hôtel de Ville: where the source puts an event whose address it could not place.
const UNKNOWN_SPOT = { lat: 48.856578, lon: 2.351828 };
const NOT_A_VENUE = /^(place|rue|avenue|boulevard|popup)\b/i;
// Activities around an exhibition carry its tag too.
const ACTIVITIES =
  /\b(ateliers?|visites?|tournois?|conf[ée]rences?|rencontres?|projections?|stages?|workshop)\b/i;

type Json = Record<string, unknown>;

const isRecord = (value: unknown): value is Json => typeof value === 'object' && value !== null;

const ENTITIES: Readonly<Record<string, string>> = {
  '&amp;': '&',
  '&nbsp;': ' ',
  '&#39;': "'",
  '&quot;': '"',
  '&lt;': '<',
  '&gt;': '>',
};

function clean(value: unknown, max: number): string {
  if (typeof value !== 'string') return '';
  const text = value
    .replace(/<[^>]*>/g, ' ')
    .replace(/&(amp|nbsp|#39|quot|lt|gt);/g, (entity) => ENTITIES[entity] ?? entity)
    .replace(/\s+/g, ' ')
    .trim();
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}

const PARIS_CLOCK = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Europe/Paris',
  dateStyle: 'short',
  timeStyle: 'medium',
});

// The source writes Paris wall-clock times with a wrong offset (+00:00 or +02:00 all year round):
// "20:30+00:00" is half past eight in the evening in Paris. Only the clock reading can be trusted.
export function parisTime(value: unknown): string | null {
  const match = typeof value === 'string' && /^(\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d)/.exec(value);
  if (!match) return null;
  const wall = Date.parse(`${match[1]}Z`);
  if (Number.isNaN(wall)) return null;
  const shown = Date.parse(`${PARIS_CLOCK.format(wall).replace(' ', 'T')}Z`);
  return new Date(wall - (shown - wall)).toISOString();
}

// The source has no venue id, and spells a venue several ways ("Église St Séverin", "Le CENTQUATRE-PARIS (104)").
export function parisVenueId(name: string): string {
  const slug = name
    .split(' - ')[0]!
    .replace(/\(.*?\)/g, '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/^(le |la |les |l['’])/, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .replace(/\bst\b/g, 'saint')
    .replace(/\bste\b/g, 'sainte')
    .replace(/-(a-|de-)?paris$/, '');
  return `paris:${slug}`;
}

interface Slot {
  startsAt: string;
  endsAt: string;
}

function slotOf(start: unknown, end: unknown): Slot | null {
  const startsAt = parisTime(start);
  const endsAt = parisTime(end);
  return startsAt && endsAt && endsAt >= startsAt ? { startsAt, endsAt } : null;
}

// The dates of a concert still to come, one per day (a club often plays two sets).
function concertSlots(raw: Json, now: Date): Slot[] {
  const given = typeof raw.occurrences === 'string' ? raw.occurrences.split(';') : [];
  const slots = given.map((slot) => slotOf(...(slot.split('_') as [string, string])));
  const whole = slotOf(raw.date_start, raw.date_end);
  // Midnight is how the source says "no hour": useless for a concert.
  const timed = typeof raw.date_start === 'string' && !raw.date_start.includes('T00:00');
  if (given.length === 0 && timed) slots.push(whole);
  const until = new Date(now.getTime() + DAYS_AHEAD * DAY_MS).toISOString();
  const days = new Map<string, Slot>();
  for (const slot of slots) {
    if (!slot || slot.endsAt < now.toISOString() || slot.startsAt > until) continue;
    if (Date.parse(slot.endsAt) - Date.parse(slot.startsAt) >= DAY_MS) continue;
    const day = slot.startsAt.slice(0, 10);
    const first = days.get(day);
    if (!first || slot.startsAt < first.startsAt) days.set(day, slot);
  }
  return [...days.values()].sort((a, b) => a.startsAt.localeCompare(b.startsAt));
}

// One record of the agenda as events of the app: one per date for a concert, one for the whole
// period of an exhibition, none when it is not worth showing to a visitor.
export function parseParisRecord(raw: Json, now: Date): DetourEvent[] {
  const { id, lat_lon: point, address_zipcode: zip, url } = raw;
  const title = clean(raw.title, 120);
  const placeName = clean(raw.address_name, 120);
  const tags = typeof raw.qfap_tags === 'string' ? raw.qfap_tags.split(';') : [];
  if (typeof id !== 'string' || !title || !placeName || !isRecord(point)) return [];
  if (typeof point.lat !== 'number' || typeof point.lon !== 'number') return [];
  if (point.lat === UNKNOWN_SPOT.lat && point.lon === UNKNOWN_SPOT.lon) return [];
  if (typeof zip !== 'string' || !zip.startsWith('75')) return [];
  if (LOCAL_VENUES.test(placeName) || NOT_A_VENUE.test(placeName) || ACTIVITIES.test(title))
    return [];
  const price = clean(raw.price_detail, 200);
  const coverUrl =
    typeof raw.cover_url === 'string' &&
    raw.cover_url.startsWith('https://') &&
    raw.cover_url.length <= 500
      ? raw.cover_url
      : '';
  const coverCredit = clean(raw.cover_credit, 160);
  const base = {
    title,
    theme: '',
    description: clean(raw.lead_text, 160),
    placeName,
    area: '',
    latitude: point.lat,
    longitude: point.lon,
    free: raw.price_type === 'gratuit',
    priceNote: price.length <= 60 ? price : '',
    venueId: parisVenueId(placeName),
    url: typeof url === 'string' && url.startsWith('https://') ? url : '',
    ...(coverUrl ? { imageUrl: coverUrl } : {}),
    ...(coverUrl && coverCredit ? { imageCredit: coverCredit } : {}),
  };
  const period = slotOf(raw.date_start, raw.date_end);
  if (!period || period.endsAt < now.toISOString()) return [];
  const length = Date.parse(period.endsAt) - Date.parse(period.startsAt);
  if (tags.includes('Expo') && !tags.includes('Atelier') && length >= MIN_EXHIBITION_MS) {
    return [{ ...base, id: `paris-${id}`, kind: 'exhibition', ...period }];
  }
  if (!tags.includes('Concert')) return [];
  const slots = concertSlots(raw, now);
  if (slots.length > MAX_CONCERT_DATES) return [];
  return slots.map((slot) => ({
    ...base,
    id: `paris-${id}-${slot.startsAt.slice(0, 10)}`,
    kind: 'concert',
    ...slot,
  }));
}

// The same show is often published twice: by the venue and by the band, or once per set.
function withoutTwins(events: readonly DetourEvent[]): DetourEvent[] {
  const seen = new Set<string>();
  return events.filter((event) => {
    const when = event.kind === 'concert' ? event.startsAt.slice(0, 10) : '';
    const key = [event.venueId, event.title.toLowerCase(), when].join('|');
    return !seen.has(key) && Boolean(seen.add(key));
  });
}

// Every exhibition and concert of the next three months. Any failure stops the job.
export async function fetchParisEvents(
  now: Date,
  fetchFn: typeof fetch = fetch,
): Promise<DetourEvent[]> {
  const today = now.toISOString().slice(0, 10);
  const until = new Date(now.getTime() + DAYS_AHEAD * DAY_MS).toISOString().slice(0, 10);
  const records = new Map<unknown, Json>();
  let total = Infinity;
  for (let offset = 0; offset < total; offset += PAGE) {
    const params = new URLSearchParams({
      select: FIELDS,
      where: `date_start < date'${until}' and date_end >= date'${today}' and (qfap_tags like 'Expo' or qfap_tags like 'Concert')`,
      // Without an order, pages overlap and events go missing.
      order_by: 'id',
      limit: String(PAGE),
      offset: String(offset),
    });
    const response = await fetchFn(`${API}?${params}`, {
      headers: { 'user-agent': USER_AGENT },
      signal: AbortSignal.timeout(60_000),
    });
    if (!response.ok) throw new Error(`Que faire à Paris answered ${response.status}`);
    const body: unknown = await response.json();
    if (!isRecord(body) || typeof body.total_count !== 'number' || !Array.isArray(body.results)) {
      throw new Error('Que faire à Paris: unexpected reply');
    }
    total = body.total_count;
    for (const raw of body.results.filter(isRecord)) records.set(raw.id, raw);
  }
  if (records.size !== total) {
    throw new Error(`Que faire à Paris: ${records.size} records read out of ${total}`);
  }
  const events = [...records.values()].flatMap((raw) => parseParisRecord(raw, now));
  events.sort((a, b) => a.startsAt.localeCompare(b.startsAt) || a.id.localeCompare(b.id));
  return withoutTwins(events);
}
