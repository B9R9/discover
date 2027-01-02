import type { DetourEvent } from '@discover/shared';

import { buildUserTasteProfile, scoreEventForUser } from './tasteProfile';

const BASE_EVENT: DetourEvent = {
  id: 'ev-1',
  title: 'Exposition nordique',
  kind: 'exhibition',
  theme: 'art',
  description: 'Une rétrospective.',
  placeName: 'Ateneum',
  venueId: 'hel-ateneum',
  area: 'Keskusta',
  latitude: 60.17,
  longitude: 24.94,
  startsAt: '2027-01-02T10:00:00Z',
  endsAt: '2027-02-01T18:00:00Z',
  free: true,
  priceNote: 'Gratuit',
};

describe('tasteProfile', () => {
  it('flags cold start when no visits, favorites or chips exist', () => {
    const profile = buildUserTasteProfile({
      discoveredCategories: [],
      favoritePlaceIds: [],
      listenedWalkThemes: [],
      explicitPrefs: [],
    });
    expect(profile.isColdStart).toBe(true);
    expect(scoreEventForUser(BASE_EVENT, profile).score).toBe(10);
  });

  it('boosts scores deterministically from cultural discoveries, favorites, and chips', () => {
    const profile = buildUserTasteProfile({
      discoveredCategories: ['culture', 'culture'],
      favoritePlaceIds: ['hel-ateneum'],
      listenedWalkThemes: ['art'],
      explicitPrefs: [{ key: 'free', weight: 1, updatedAt: 1 }],
    });
    expect(profile.isColdStart).toBe(false);
    const scored = scoreEventForUser(BASE_EVENT, profile);
    expect(scored.score).toBeGreaterThan(70);
    expect(scored.reasonKey).toBe('events.reason.favoriteVenue');
  });

  it('penalizes dismissed events strongly', () => {
    const profile = buildUserTasteProfile({
      discoveredCategories: ['culture'],
      favoritePlaceIds: [],
      listenedWalkThemes: [],
      explicitPrefs: [{ key: 'dismiss:ev-1', weight: -1, updatedAt: 1 }],
    });
    expect(scoreEventForUser(BASE_EVENT, profile).score).toBeLessThan(0);
  });
});
