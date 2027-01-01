import { currentLanguage } from '@/lib/i18n/language';

import { GUIDES } from './useGuidePlaces';

interface GuideText {
  description: string;
  url: string;
}

// The guide is only written in French and English: the other languages read the English one.
export function guideText(placeId: string): GuideText | null {
  // A place id belongs to one city only (cities.test.ts).
  const entry = Object.values(GUIDES)
    .flat()
    .find((place) => place.id === placeId);
  if (!entry) return null;
  return { description: currentLanguage() === 'fr' ? entry.fr : entry.en, url: entry.url };
}
