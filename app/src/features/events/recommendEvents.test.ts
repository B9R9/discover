import type { DetourEvent } from '@discover/shared';

import { recommendEvents } from './recommendEvents';
import { buildUserTasteProfile } from './tasteProfile';

function makeEvent(
  id: string,
  venueId: string,
  kind: 'exhibition' | 'concert',
  free = false,
): DetourEvent {
  return {
    id,
    title: `Event ${id}`,
    kind,
    theme: kind === 'concert' ? 'music' : 'art',
    description: 'Description',
    placeName: venueId,
    venueId,
    area: 'Center',
    latitude: 60.17,
    longitude: 24.94,
    startsAt: '2027-01-02T10:00:00Z',
    endsAt: '2027-01-05T20:00:00Z',
    free,
    priceNote: free ? 'Gratuit' : '15 €',
  };
}

describe('recommendEvents', () => {
  const now = new Date('2027-01-02T12:00:00Z');

  it('enforces max 2 events per venue in the top 5 and filters dismissed events', () => {
    const events = [
      makeEvent('a1', 'ateneum', 'exhibition'),
      makeEvent('a2', 'ateneum', 'exhibition'),
      makeEvent('a3', 'ateneum', 'exhibition'),
      makeEvent('b1', 'amos', 'exhibition'),
      makeEvent('c1', 'tavastia', 'concert', true),
      makeEvent('d1', 'kiasma', 'exhibition'),
    ];
    const profile = buildUserTasteProfile({
      discoveredCategories: ['culture'],
      favoritePlaceIds: [],
      listenedWalkThemes: [],
      explicitPrefs: [
        { key: 'dismiss:b1', weight: -1, updatedAt: 1 },
        { key: 'free', weight: 1, updatedAt: 1 },
      ],
    });

    const recs = recommendEvents(events, profile, now, 'Europe/Helsinki', {
      limit: 5,
      maxPerVenue: 2,
    });
    expect(recs.length).toBe(4);
    expect(recs.filter((r) => r.event.venueId === 'ateneum').length).toBe(2);
    expect(recs.some((r) => r.event.id === 'b1')).toBe(false);
    expect(recs[0]?.reasonKey).toBeTruthy();
  });

  it('uses the destination timezone instead of the Helsinki default', () => {
    const event = {
      ...makeEvent('ny', 'ny:venue', 'concert'),
      startsAt: '2027-01-02T23:30:00Z',
      endsAt: '2027-01-03T02:00:00Z',
    };
    const profile = buildUserTasteProfile({
      discoveredCategories: [],
      favoritePlaceIds: [],
      listenedWalkThemes: [],
      explicitPrefs: [],
    });

    const recs = recommendEvents([event], profile, now, 'America/New_York');
    expect(recs.map((entry) => entry.event.id)).toContain('ny');
  });
});
