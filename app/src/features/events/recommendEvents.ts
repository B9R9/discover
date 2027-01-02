import type { DetourEvent } from '@discover/shared';

import { isEventActiveToday } from './cityEvents';
import { scoreEventForUser, type ScoredEvent, type UserTasteProfile } from './tasteProfile';

// Ranks active-today events using the on-device taste profile.
// Enforces venue diversity: at most maxPerVenue (default 2) events from the same venue in the top list.
export function recommendEvents(
  events: readonly DetourEvent[],
  profile: UserTasteProfile,
  now: Date,
  timeZone: string,
  options: { limit?: number; maxPerVenue?: number } = {},
): ScoredEvent[] {
  const limit = options.limit ?? 5;
  const maxPerVenue = options.maxPerVenue ?? 2;

  const active = events.filter((event) => isEventActiveToday(event, now, timeZone));
  const ranked = active
    .map((event) => scoreEventForUser(event, profile))
    .filter((entry) => entry.score >= 0)
    .sort((a, b) => b.score - a.score || a.event.startsAt.localeCompare(b.event.startsAt));

  const venueCount = new Map<string, number>();
  const picked: ScoredEvent[] = [];

  for (const entry of ranked) {
    if (picked.length >= limit) break;
    const venueKey = entry.event.venueId ?? entry.event.placeName.toLowerCase();
    const used = venueCount.get(venueKey) ?? 0;
    if (used >= maxPerVenue) continue;
    venueCount.set(venueKey, used + 1);
    picked.push(entry);
  }

  return picked;
}
