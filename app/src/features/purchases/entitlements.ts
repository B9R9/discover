import { findDestination, type CountryId } from '@/features/city/destinations';

import {
  cityProductId,
  countryProductId,
  FREE_AUDIO_PREVIEWS,
  FREE_WALKS_PER_CITY,
  isCommercialProductId,
  MULTI_AUDIO_SKU,
  walksProductId,
} from './catalog';

export interface CityEntitlements {
  cityId: string;
  countryId: CountryId | null;
  cityUnlocked: boolean;
  countryUnlocked: boolean;
  multiAudioUnlocked: boolean;
  allWalksUnlocked: boolean;
  freeWalksQuota: number;
  freeAudioPreviews: number;
  showNativeAds: boolean;
}

// Pure offline entitlement resolver.
// Buying a country pack unlocks all its autonomous cities and art villages (audio + walks + ad-free).
// Any purchase hides native sponsor cards immediately.
export function resolveEntitlements(
  ownedProductIds: readonly string[],
  cityId: string,
  countryIdOverride?: CountryId | null,
): CityEntitlements {
  const owned = new Set(ownedProductIds);
  const countryId = countryIdOverride ?? findDestination(cityId)?.countryId ?? null;
  const countryUnlocked = countryId !== null && owned.has(countryProductId(countryId));
  const cityUnlocked = countryUnlocked || owned.has(cityProductId(cityId));
  const multiAudioUnlocked = cityUnlocked || owned.has(MULTI_AUDIO_SKU);
  const allWalksUnlocked = cityUnlocked || owned.has(walksProductId(cityId));
  const hasAnyPurchase = ownedProductIds.some(isCommercialProductId);

  return {
    cityId,
    countryId,
    cityUnlocked,
    countryUnlocked,
    multiAudioUnlocked,
    allWalksUnlocked,
    freeWalksQuota: FREE_WALKS_PER_CITY,
    freeAudioPreviews: FREE_AUDIO_PREVIEWS,
    showNativeAds: !hasAnyPurchase,
  };
}

export function isWalkLocked(
  index: number,
  entitlements: CityEntitlements,
  monetizationEnabled: boolean,
): boolean {
  if (!monetizationEnabled) return false;
  if (entitlements.allWalksUnlocked) return false;
  return index >= entitlements.freeWalksQuota;
}

export function isAudioLocked(
  previewCountUsed: number,
  entitlements: CityEntitlements,
  monetizationEnabled: boolean,
): boolean {
  if (!monetizationEnabled) return false;
  if (entitlements.multiAudioUnlocked) return false;
  return previewCountUsed >= entitlements.freeAudioPreviews;
}
