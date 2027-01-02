import { useMemo } from 'react';

import type { CachedPlace } from '@/db/placesCache';
import type { CityId } from '@/features/city/cities';
import { useCity } from '@/features/city/useCity';
import { useCityPack } from '@/features/city/useCityPack';
import guideHelsinki from '@/features/places/guide.json';
import guideParis from '@/features/places/guideParis.json';
import guidePorvoo from '@/features/places/guidePorvoo.json';
import guideTurku from '@/features/places/guideTurku.json';
import guideTampere from '@/features/places/guideTampere.json';
import guideRovaniemi from '@/features/places/guideRovaniemi.json';
import guideFiskars from '@/features/places/guideFiskars.json';
import guideBillnas from '@/features/places/guideBillnas.json';
import guideMathildedal from '@/features/places/guideMathildedal.json';
import guideBlancMesnil from '@/features/places/guideBlancMesnil.json';
import guideBordeaux from '@/features/places/guideBordeaux.json';
import guideNewYork from '@/features/places/guideNewYork.json';

export interface LocalizedPlaceText {
  fr: string;
  en: string;
  fi?: string;
}

export interface PlaceHistory {
  classic: LocalizedPlaceText;
  unusual: LocalizedPlaceText;
}

export interface GuidePlace {
  id: string;
  kind: number;
  name: string;
  address: string;
  url: string;
  fr: string;
  en: string;
  fi?: string;
  latitude: number;
  longitude: number;
  photoUrl?: string;
  photoCredit?: string;
  longDescription?: LocalizedPlaceText;
  tips?: LocalizedPlaceText;
  history?: PlaceHistory;
}

export const GUIDES: Partial<Record<CityId, GuidePlace[]>> = {
  helsinki: guideHelsinki,
  paris: guideParis,
  porvoo: guidePorvoo,
  turku: guideTurku,
  tampere: guideTampere,
  rovaniemi: guideRovaniemi,
  fiskars: guideFiskars,
  billnas: guideBillnas,
  mathildedal: guideMathildedal,
  'blanc-mesnil': guideBlancMesnil,
  bordeaux: guideBordeaux,
  'new-york': guideNewYork,
};

// `kind: 2` merges museums and libraries under `culture`.
// `kind: 4` is strictly markets & food courts (separate from cafes/restaurants).
export const CATEGORY_BY_KIND = [
  'café',
  'restaurant',
  'culture',
  'sauna',
  'marché',
  'parc',
  'plage',
  'shopping',
] as const;

export type GuideCategoryKey = (typeof CATEGORY_BY_KIND)[number];

// Convertit les POIs de guide.json (explore) au format CachedPlace pour la carte.
export function useGuidePlaces(): CachedPlace[] {
  const city = useCity();
  const pack = useCityPack(city);
  return useMemo(() => {
    const places = pack?.places ?? GUIDES[city.id] ?? [];
    return places.map((p) => ({
      id: p.id,
      areaId: city.areaId,
      name: p.name,
      latitude: p.latitude,
      longitude: p.longitude,
      category: CATEGORY_BY_KIND[p.kind] || 'lieu',
      discovered: false,
      recommended: true,
    }));
  }, [city, pack]);
}

// Catégories disponibles pour les toggles.
export const GUIDE_CATEGORIES = [
  { key: 'café', label: 'Cafés', icon: '☕' },
  { key: 'restaurant', label: 'Restaurants', icon: '🍽️' },
  { key: 'marché', label: 'Marchés & food courts', icon: '🧺' },
  { key: 'culture', label: 'Culture', icon: '🏛️' },
  { key: 'sauna', label: 'Saunas', icon: '🧖' },
  { key: 'parc', label: 'Parcs', icon: '🌳' },
  { key: 'plage', label: 'Plages', icon: '🏖️' },
  { key: 'shopping', label: 'Shopping', icon: '🛍️' },
] as const;
