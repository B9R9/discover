import {
  cityProductId,
  countryProductId,
  FREE_AUDIO_PREVIEWS,
  FREE_WALKS_PER_CITY,
  MULTI_AUDIO_SKU,
  walksProductId,
} from './catalog';
import { isAudioLocked, isWalkLocked, resolveEntitlements } from './entitlements';

describe('resolveEntitlements', () => {
  it('grants free discovery quota and shows native ads with no purchases', () => {
    const ent = resolveEntitlements([], 'helsinki');
    expect(ent.cityUnlocked).toBe(false);
    expect(ent.countryUnlocked).toBe(false);
    expect(ent.multiAudioUnlocked).toBe(false);
    expect(ent.allWalksUnlocked).toBe(false);
    expect(ent.freeWalksQuota).toBe(FREE_WALKS_PER_CITY);
    expect(ent.freeAudioPreviews).toBe(FREE_AUDIO_PREVIEWS);
    expect(ent.showNativeAds).toBe(true);
  });

  it('unlocks every Finnish autonomous city and art village when country_finland is owned', () => {
    const finnishIds = [
      'helsinki',
      'porvoo',
      'turku',
      'tampere',
      'rovaniemi',
      'fiskars',
      'mathildedal',
      'billnas',
    ];
    for (const id of finnishIds) {
      const ent = resolveEntitlements([countryProductId('finland')], id);
      expect(ent.countryUnlocked).toBe(true);
      expect(ent.cityUnlocked).toBe(true);
      expect(ent.multiAudioUnlocked).toBe(true);
      expect(ent.allWalksUnlocked).toBe(true);
      expect(ent.showNativeAds).toBe(false);
    }
    const paris = resolveEntitlements([countryProductId('finland')], 'paris');
    expect(paris.countryUnlocked).toBe(false);
    expect(paris.cityUnlocked).toBe(false);
    // Any commercial purchase disables native ads across the app.
    expect(paris.showNativeAds).toBe(false);
  });

  it('handles single-city purchase without unlocking neighboring cities', () => {
    const owned = [cityProductId('blanc-mesnil')];
    expect(owned[0]).toBe('city_blanc_mesnil');
    const bm = resolveEntitlements(owned, 'blanc-mesnil');
    expect(bm.cityUnlocked).toBe(true);
    expect(bm.countryUnlocked).toBe(false);
    expect(bm.showNativeAds).toBe(false);

    const paris = resolveEntitlements(owned, 'paris');
    expect(paris.cityUnlocked).toBe(false);
    expect(paris.allWalksUnlocked).toBe(false);
    expect(paris.showNativeAds).toBe(false);
  });

  it('handles standalone multi-audio and walks unlocks', () => {
    const audioOnly = resolveEntitlements([MULTI_AUDIO_SKU], 'paris');
    expect(audioOnly.multiAudioUnlocked).toBe(true);
    expect(audioOnly.allWalksUnlocked).toBe(false);
    expect(audioOnly.showNativeAds).toBe(false);

    const walksOnly = resolveEntitlements([walksProductId('helsinki')], 'helsinki');
    expect(walksOnly.allWalksUnlocked).toBe(true);
    expect(walksOnly.multiAudioUnlocked).toBe(false);
    expect(walksOnly.showNativeAds).toBe(false);
  });

  it('gates walks and audio only when monetization flag is enabled', () => {
    const free = resolveEntitlements([], 'helsinki');
    expect(isWalkLocked(0, free, true)).toBe(false);
    expect(isWalkLocked(1, free, true)).toBe(false);
    expect(isWalkLocked(2, free, true)).toBe(true);
    expect(isWalkLocked(2, free, false)).toBe(false);

    expect(isAudioLocked(2, free, true)).toBe(false);
    expect(isAudioLocked(3, free, true)).toBe(true);
    expect(isAudioLocked(3, free, false)).toBe(false);
  });
});
