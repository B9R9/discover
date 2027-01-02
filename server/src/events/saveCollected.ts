import type { Sql } from '../db.ts';
import type { CollectedEvent } from './linkedEvents.ts';

// Replaces the collected events in one transaction: an event gone from the source disappears,
// our own events (no external id) are never touched. Returns how many were removed.
export async function saveCollectedEvents(
  sql: Sql,
  events: readonly CollectedEvent[],
): Promise<number> {
  // An empty list means the source is broken, not that Helsinki has no exhibition.
  if (events.length === 0) throw new Error('No event collected: nothing saved');
  return sql.begin(async (tx) => {
    for (const e of events) {
      await tx`
        insert into events (external_id, source, title, kind, description, place_name, venue_id, area,
          latitude, longitude, starts_at, ends_at, free, price_note, url, image_url, image_credit, texts)
        values (${e.externalId}, 'linkedevents', ${e.title}, ${e.kind}, ${e.description},
          ${e.placeName}, ${e.venueId}, ${e.area}, ${e.latitude}, ${e.longitude}, ${e.startsAt},
          ${e.endsAt}, ${e.free}, ${e.priceNote}, ${e.url}, ${e.imageUrl}, ${e.imageCredit}, ${tx.json(e.texts)})
        on conflict (external_id) do update set title = excluded.title, kind = excluded.kind,
          description = excluded.description, place_name = excluded.place_name,
          venue_id = excluded.venue_id, area = excluded.area, latitude = excluded.latitude,
          longitude = excluded.longitude, starts_at = excluded.starts_at, ends_at = excluded.ends_at,
          free = excluded.free, price_note = excluded.price_note, url = excluded.url,
          image_url = excluded.image_url, image_credit = excluded.image_credit,
          texts = excluded.texts`;
    }
    const kept = events.map((event) => event.externalId);
    const removed = await tx`
      delete from events
      where source = 'linkedevents' and external_id <> all(${tx.array(kept)}::text[])`;
    return removed.count;
  });
}
