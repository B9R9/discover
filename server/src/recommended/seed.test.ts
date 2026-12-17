import assert from 'node:assert/strict';
import { test } from 'node:test';

import { matchPlace, parseRecommended, type RecommendedSeed } from './seed.ts';

const ekberg: RecommendedSeed = {
  name: 'Ekberg 1852',
  category: 'food',
  latitude: 60.1645,
  longitude: 24.9383,
  source: 'https://example.org',
};

test('a pick matches the nearest place sharing a word of its name', () => {
  const match = matchPlace(ekberg, [
    { id: 'node/2', name: 'Café Ekberg', distanceMeters: 40 },
    { id: 'node/1', name: 'Fazer Café', distanceMeters: 5 },
    { id: 'node/3', name: 'Ekberg', distanceMeters: 120 },
  ]);
  assert.equal(match?.id, 'node/2');
});

test('generic words and far places do not match', () => {
  assert.equal(matchPlace(ekberg, [{ id: 'a', name: 'Café Bar', distanceMeters: 3 }]), null);
  assert.equal(matchPlace(ekberg, [{ id: 'b', name: 'Ekberg', distanceMeters: 400 }]), null);
});

test('a file with one bad place is refused as a whole', () => {
  assert.equal(parseRecommended({ areaId: 'helsinki', places: [ekberg] })?.places.length, 1);
  assert.equal(
    parseRecommended({ areaId: 'helsinki', places: [ekberg, { ...ekberg, category: 'bar' }] }),
    null,
  );
  assert.equal(parseRecommended({ places: [ekberg] }), null);
});
