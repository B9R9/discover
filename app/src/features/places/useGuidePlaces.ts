import { useMemo } from 'react';

import type { CachedPlace } from '@/db/placesCache';
import type { CityId } from '@/features/city/cities';
import { useCity } from '@/features/city/useCity';
import guideHelsinki from '@/features/places/guide.json';
import guideParis from '@/features/places/guideParis.json';

export interface GuidePlace {
  id: string;
  kind: number;
  name: string;
  address: string;
  url: string;
  fr: string;
  en: string;
  latitude: number;
  longitude: number;
}

export const GUIDES: Record<CityId, GuidePlace[]> = {
  helsinki: guideHelsinki,
  paris: guideParis,
};

// Convertit les POIs de guide.json (explore) au format CachedPlace pour la carte.
export function useGuidePlaces(): CachedPlace[] {
  const city = useCity();
  return useMemo(() => {
    return GUIDES[city.id].map((p) => ({
      id: p.id,
      areaId: city.areaId,
      name: p.name,
      latitude: p.latitude,
      longitude: p.longitude,
      category: ['café', 'restaurant', 'musée', 'sauna', 'marché', 'parc'][p.kind] || 'lieu',
      discovered: false,
      recommended: true,
    }));
  }, [city]);
}

// Catégories disponibles pour les toggles.
export const GUIDE_CATEGORIES = [
  { key: 'café', label: 'Cafés', icon: '☕' },
  { key: 'restaurant', label: 'Restaurants', icon: '🍽️' },
  { key: 'musée', label: 'Musées', icon: '🏛️' },
  { key: 'sauna', label: 'Saunas', icon: '🧖' },
  { key: 'marché', label: 'Marchés', icon: '🛒' },
  { key: 'parc', label: 'Parcs', icon: '🌳' },
] as const;
