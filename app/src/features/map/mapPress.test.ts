import type { MapRef } from '@maplibre/maplibre-react-native';

import { readMapPress } from './mapPress';

jest.mock('@maplibre/maplibre-react-native', () => ({}));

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
  expect(await readMapPress(fakeMap({ 'walk-start': start }), [10, 10], { venues: true })).toEqual({
    kind: 'walk',
    walkId: 'walk-3',
  });
});

test('the start wins over another line that runs under it', async () => {
  const map = fakeMap({ 'walks-line': { id: 'walk-1' }, 'walk-start': start });
  expect(await readMapPress(map, [10, 10], { venues: true })).toEqual({
    kind: 'walk',
    walkId: 'walk-3',
  });
});

test('a tap on the line opens the walk', async () => {
  expect(
    await readMapPress(fakeMap({ 'walks-line': { id: 'walk-1' } }), [10, 10], { venues: true }),
  ).toEqual({
    kind: 'walk',
    walkId: 'walk-1',
  });
});

test('a place drawn over a start wins', async () => {
  const map = fakeMap({ 'walk-start': start, 'poi-halo': { id: 'hel-0' } });
  expect(await readMapPress(map, [10, 10], { venues: true })).toEqual({
    kind: 'place',
    placeId: 'hel-0',
  });
});

test('a tap on nothing we draw opens nothing', async () => {
  expect(
    await readMapPress(fakeMap({ 'user-position-dot': {} }), [10, 10], { venues: true }),
  ).toBeNull();
});

test('an event venue wins over a walk, only while the events are shown', async () => {
  const map = fakeMap({ 'walk-start': start, 'event-venue-halo': { id: 'hall' } });
  expect(await readMapPress(map, [10, 10], { venues: true })).toEqual({
    kind: 'venue',
    venueId: 'hall',
  });
  expect(await readMapPress(map, [10, 10], { venues: false })).toEqual({
    kind: 'walk',
    walkId: 'walk-3',
  });
});
