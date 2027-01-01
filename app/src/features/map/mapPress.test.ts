import type { MapRef } from '@maplibre/maplibre-react-native';

import { readMapPress } from './mapPress';

type Drawn = Record<string, Record<string, string>>;

// Like the native map: without `layers`, a query answers for every layer.
function fakeMap(drawn: Drawn) {
  const queryRenderedFeatures = async (_where: unknown, options?: { layers?: string[] }) =>
    Object.entries(drawn)
      .filter(([layer]) => !options?.layers || options.layers.includes(layer))
      .map(([, properties]) => ({ type: 'Feature', properties, geometry: null }));
  return { queryRenderedFeatures } as unknown as Pick<MapRef, 'queryRenderedFeatures'>;
}

const start = { id: 'walk-3-start', walkId: 'walk-3', kind: 'start' };

test('a tap on the start of a walk opens that walk', async () => {
  expect(await readMapPress(fakeMap({ 'walk-start': start }), [10, 10])).toEqual({
    kind: 'walk',
    walkId: 'walk-3',
  });
});

test('the start wins over another line that runs under it', async () => {
  const map = fakeMap({ 'walks-line': { id: 'walk-1' }, 'walk-start': start });
  expect(await readMapPress(map, [10, 10])).toEqual({ kind: 'walk', walkId: 'walk-3' });
});

test('a tap on the line opens the walk', async () => {
  expect(await readMapPress(fakeMap({ 'walks-line': { id: 'walk-1' } }), [10, 10])).toEqual({
    kind: 'walk',
    walkId: 'walk-1',
  });
});

test('a place drawn over a start wins', async () => {
  const map = fakeMap({ 'walk-start': start, 'poi-halo': { id: 'hel-0' } });
  expect(await readMapPress(map, [10, 10])).toEqual({ kind: 'place', placeId: 'hel-0' });
});

test('a tap on nothing we draw opens nothing', async () => {
  expect(await readMapPress(fakeMap({ 'user-position-dot': {} }), [10, 10])).toBeNull();
});

test('an event venue answers only when its layer is shown, and a place still wins', async () => {
  const map = fakeMap({ 'event-venue-halo': { id: 'paris:trianon' } });
  expect(await readMapPress(map, [10, 10])).toBeNull();
  expect(await readMapPress(map, [10, 10], { venues: true })).toEqual({
    kind: 'venue',
    venueId: 'paris:trianon',
  });
  const both = fakeMap({
    'event-venue-halo': { id: 'paris:trianon' },
    'poi-icons': { id: 'par-8' },
  });
  expect(await readMapPress(both, [10, 10], { venues: true })).toEqual({
    kind: 'place',
    placeId: 'par-8',
  });
});
