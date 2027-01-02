import { currentLanguage, type Language } from '@/lib/i18n/language';

import {
  CATEGORY_BY_KIND,
  GUIDES,
  type GuidePlace,
  type LocalizedPlaceText,
} from './useGuidePlaces';

export interface ResolvedPlaceDetails {
  id: string;
  name: string;
  address: string;
  category: string;
  latitude: number;
  longitude: number;
  description: string;
  longDescription: string;
  tips: string | null;
  history: {
    classic: string;
    unusual: string;
  } | null;
  photoUrl: string | null;
  photoCredit: string | null;
  url: string;
}

function pickLocalized(text: LocalizedPlaceText, lang: Language): string {
  if (lang === 'fr') return text.fr;
  if (lang === 'fi' && text.fi) return text.fi;
  return text.en;
}

export function findGuidePlace(placeId: string): GuidePlace | null {
  for (const list of Object.values(GUIDES)) {
    const found = list.find((place) => place.id === placeId);
    if (found) return found;
  }
  return null;
}

// Resolves localized short hook, long description, tips, and dual history for a guide POI.
export function guideText(placeId: string): ResolvedPlaceDetails | null {
  const entry = findGuidePlace(placeId);
  if (!entry) return null;
  const lang = currentLanguage();
  const description = pickLocalized({ fr: entry.fr, en: entry.en, fi: entry.fi }, lang);
  const longDescription = entry.longDescription
    ? pickLocalized(entry.longDescription, lang)
    : description;
  const tips = entry.tips ? pickLocalized(entry.tips, lang) : null;
  const history = entry.history
    ? {
        classic: pickLocalized(entry.history.classic, lang),
        unusual: pickLocalized(entry.history.unusual, lang),
      }
    : null;

  return {
    id: entry.id,
    name: entry.name,
    address: entry.address,
    category: CATEGORY_BY_KIND[entry.kind] || 'lieu',
    latitude: entry.latitude,
    longitude: entry.longitude,
    description,
    longDescription,
    tips,
    history,
    photoUrl: entry.photoUrl?.trim() || null,
    photoCredit: entry.photoCredit?.trim() || null,
    url: entry.url,
  };
}
