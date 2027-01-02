import type { CountryId } from '@/features/city/destinations';

export const CITY_SKU_PREFIX = 'city_';
export const COUNTRY_SKU_PREFIX = 'country_';
export const WALKS_SKU_PREFIX = 'unlock_walks_';
export const MULTI_AUDIO_SKU = 'unlock_multi_audio';

export const FREE_WALKS_PER_CITY = 2;
export const FREE_AUDIO_PREVIEWS = 3;

export interface OfferPrices {
  city: string;
  country: string;
  multiAudio: string;
  walks: string;
}

// Placeholder display prices until live localized StoreKit / Play Billing prices are fetched.
export const DEFAULT_OFFER_PRICES: OfferPrices = {
  city: '4,99 €',
  country: '14,99 €',
  multiAudio: '2,99 €',
  walks: '2,99 €',
};

// Store product ids accept no hyphen; replace hyphens with underscores reversibly.
function sanitizeSkuSegment(raw: string): string {
  return raw.toLowerCase().replaceAll('-', '_');
}

export function cityProductId(cityId: string): string {
  return `${CITY_SKU_PREFIX}${sanitizeSkuSegment(cityId)}`;
}

export function countryProductId(countryId: CountryId | string): string {
  return `${COUNTRY_SKU_PREFIX}${sanitizeSkuSegment(countryId)}`;
}

export function walksProductId(cityId: string): string {
  return `${WALKS_SKU_PREFIX}${sanitizeSkuSegment(cityId)}`;
}

export function isCommercialProductId(productId: string): boolean {
  return (
    productId === MULTI_AUDIO_SKU ||
    productId.startsWith(CITY_SKU_PREFIX) ||
    productId.startsWith(COUNTRY_SKU_PREFIX) ||
    productId.startsWith(WALKS_SKU_PREFIX)
  );
}
