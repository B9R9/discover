import type { DetourEvent } from '@discover/shared';

import type { TastePreference } from '@/db/tastePreferences';

export type TasteChipKey = 'exhibition' | 'concert' | 'free' | 'unusual' | 'outdoor';

export const TASTE_CHIPS: readonly TasteChipKey[] = [
  'exhibition',
  'concert',
  'free',
  'unusual',
  'outdoor',
];

export interface UserTasteProfile {
  isColdStart: boolean;
  categoryWeights: Record<string, number>;
  favoritePlaceIds: Set<string>;
  preferredTags: Set<string>;
  dismissedEventIds: Set<string>;
  dismissedTags: Set<string>;
}

// Builds a 100% on-device taste profile from local discoveries, favorites, and explicit chips.
// Never sends any visit history to a server.
export function buildUserTasteProfile(input: {
  discoveredCategories: readonly string[];
  favoritePlaceIds: readonly string[];
  listenedWalkThemes: readonly string[];
  explicitPrefs: readonly TastePreference[];
}): UserTasteProfile {
  const categoryWeights: Record<string, number> = {};
  const addWeight = (key: string, delta: number) => {
    const normalized = key.trim().toLowerCase();
    if (!normalized) return;
    categoryWeights[normalized] = (categoryWeights[normalized] ?? 0) + delta;
  };

  for (const cat of input.discoveredCategories) {
    addWeight(cat, 10);
  }
  for (const theme of input.listenedWalkThemes) {
    addWeight(theme, 8);
  }

  const preferredTags = new Set<string>();
  const dismissedEventIds = new Set<string>();
  const dismissedTags = new Set<string>();

  for (const pref of input.explicitPrefs) {
    if (pref.key.startsWith('dismiss:')) {
      if (pref.weight < 0) dismissedEventIds.add(pref.key.slice('dismiss:'.length));
      continue;
    }
    if (pref.weight > 0) {
      preferredTags.add(pref.key);
      addWeight(pref.key, 25);
    } else {
      dismissedTags.add(pref.key);
      addWeight(pref.key, -50);
    }
  }

  const favoritePlaceIds = new Set(input.favoritePlaceIds);
  const isColdStart =
    input.discoveredCategories.length === 0 &&
    input.favoritePlaceIds.length === 0 &&
    input.listenedWalkThemes.length === 0 &&
    preferredTags.size === 0;

  return {
    isColdStart,
    categoryWeights,
    favoritePlaceIds,
    preferredTags,
    dismissedEventIds,
    dismissedTags,
  };
}

export type RecommendationReasonKey =
  | 'events.reason.favoriteVenue'
  | 'events.reason.culture'
  | 'events.reason.music'
  | 'events.reason.free'
  | 'events.reason.today';

export interface ScoredEvent {
  event: DetourEvent;
  score: number;
  reasonKey: RecommendationReasonKey;
}

export function scoreEventForUser(event: DetourEvent, profile: UserTasteProfile): ScoredEvent {
  if (profile.dismissedEventIds.has(event.id)) {
    return { event, score: -100, reasonKey: 'events.reason.today' };
  }

  let score = 0;
  let reasonKey: RecommendationReasonKey = 'events.reason.today';

  // 1. Thematic affinity (0..50)
  const kindWeight = profile.categoryWeights[event.kind.toLowerCase()] ?? 0;
  const themeWeight = profile.categoryWeights[event.theme.toLowerCase()] ?? 0;
  const cultureBoost = event.kind === 'exhibition' ? (profile.categoryWeights.culture ?? 0) : 0;
  const thematicScore = Math.min(50, Math.max(0, kindWeight + themeWeight + cultureBoost));
  score += thematicScore;
  if (thematicScore > 0) {
    reasonKey = event.kind === 'concert' ? 'events.reason.music' : 'events.reason.culture';
  }

  // 2. Explicit preference chips (-100..+40)
  if (profile.preferredTags.has(event.kind)) {
    score += 20;
    reasonKey = event.kind === 'concert' ? 'events.reason.music' : 'events.reason.culture';
  }
  if (profile.dismissedTags.has(event.kind)) {
    score -= 100;
  }
  if (event.free && profile.preferredTags.has('free')) {
    score += 20;
    reasonKey = 'events.reason.free';
  }

  // 3. Favorite venue bonus (+30)
  if (event.venueId && profile.favoritePlaceIds.has(event.venueId)) {
    score += 30;
    reasonKey = 'events.reason.favoriteVenue';
  }

  // 4. Temporal baseline (+10)
  score += 10;

  return { event, score, reasonKey };
}
