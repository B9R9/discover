import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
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

test('French generic words do not match a neighbour', () => {
  const pick = (name: string) => ({ ...ekberg, name });
  const near = (name: string) => [{ id: 'x', name, distanceMeters: 30 }];
  assert.equal(matchPlace(pick('Place des Vosges'), near('Hôtel des Tournelles')), null);
  assert.equal(matchPlace(pick("Musée de l'Orangerie"), near('Musée du Jeu de Paume')), null);
  assert.equal(matchPlace(pick('Musée du Louvre'), near('Le Louvre'))?.id, 'x');
});

for (const [area, [count, west, south, east, north]] of Object.entries({
  helsinki: [74, 24.8, 60.1, 25.25, 60.3],
  paris: [50, 2.22, 48.81, 2.47, 48.91],
} as const)) {
  test(`the ${area} file is valid, in the city and can be matched by name`, async () => {
    const url = new URL(`../../recommended/${area}.json`, import.meta.url);
    const file = parseRecommended(JSON.parse(await readFile(url, 'utf8')));
    assert.equal(file?.areaId, area);
    assert.equal(file?.places.length, count);
    for (const place of file!.places) {
      assert.ok(place.longitude > west && place.longitude < east, place.name);
      assert.ok(place.latitude > south && place.latitude < north, place.name);
      assert.ok(matchPlace(place, [{ id: 'x', name: place.name, distanceMeters: 0 }]), place.name);
    }
  });
}
