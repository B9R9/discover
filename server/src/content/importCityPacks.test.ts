import assert from 'node:assert/strict';
import { test } from 'node:test';

import { CITY_IDS, loadAllCityPacks } from './importCityPacks.ts';

test('loads a complete pack for every destination', async () => {
  const packs = await loadAllCityPacks();
  assert.equal(packs.length, 12);
  assert.deepEqual(
    packs.map(({ cityId }) => cityId),
    CITY_IDS,
  );
  for (const { cityId, payload } of packs) {
    assert.ok(payload.places.length > 0, `${cityId} has places`);
    assert.ok(payload.moods.length > 0, `${cityId} has moods`);
    assert.ok(payload.walks.length > 0, `${cityId} has walks`);
  }
});
