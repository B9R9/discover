import { useMemo } from 'react';

import type { CachedPlace } from '@/db/placesCache';
import guide from '@/features/places/guide.json';

interface GuidePlace {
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

// Convertit les POIs de guide.json (explore) au format CachedPlace pour la carte.
export function useGuidePlaces(): CachedPlace[] {
  return useMemo(() => {
    return (guide as GuidePlace[]).map((p) => ({
      id: p.id,
      areaId: 'helsinki',
      name: p.name,
      latitude: p.latitude,
      longitude: p.longitude,
      category: ['café', 'restaurant', 'musée', 'sauna', 'marché', 'parc'][p.kind] || 'lieu',
      discovered: false,
      recommended: true,
    }));
  }, []);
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
