import { addDiscovery, getDiscovery, listDiscoveries } from './discoveries';
import { migrate } from './migrations';
import { addOwnedMap, listOwnedMaps } from './ownedMaps';
import { addPhoto, getPhoto } from './photos';
import { listCachedPlaces, listPlacesWithDiscovery, replaceCachedPlaces } from './placesCache';
import { getSetting, setSetting } from './settings';
import { openTestDb } from './testDb';
import { addPathPoint, listPathPoints } from './walkedPaths';

async function freshDb() {
  const db = openTestDb();
  await migrate(db);
  return db;
}

const photo = {
  uri: 'file:///photo.jpg',
  latitude: 44.39,
  longitude: -1.16,
  accuracy: 8,
  takenAt: 1000,
};

test('stores a discovery with its photo and reads it back', async () => {
  const db = await freshDb();
  const photoId = await addPhoto(db, photo);
  const discovery = {
    placeId: 'osm:node/1',
    discoveredAt: 2000,
    path: [
      { latitude: 44.38, longitude: -1.15 },
      { latitude: 44.39, longitude: -1.16 },
    ],
    photoId,
  };
  await addDiscovery(db, discovery);

  expect(await getPhoto(db, photoId)).toEqual({ id: photoId, ...photo });
  expect(await getDiscovery(db, 'osm:node/1')).toEqual(discovery);
  expect(await listDiscoveries(db)).toHaveLength(1);
  expect(await getDiscovery(db, 'unknown')).toBeNull();
});

test('refuses a discovery without an existing photo', async () => {
  const db = await freshDb();
  await expect(
    addDiscovery(db, { placeId: 'p', discoveredAt: 1, path: [], photoId: 42 }),
  ).rejects.toThrow();
});

test('keeps the first unlock of a city', async () => {
  const db = await freshDb();
  await addOwnedMap(db, { areaId: 'biscarrosse', source: 'free', unlockedAt: 1 });
  await addOwnedMap(db, { areaId: 'biscarrosse', source: 'purchased', unlockedAt: 2 });
  expect(await listOwnedMaps(db)).toEqual([
    { areaId: 'biscarrosse', source: 'free', unlockedAt: 1 },
  ]);
});

test('lists walked points since a date, in order', async () => {
  const db = await freshDb();
  await addPathPoint(db, { latitude: 1, longitude: 1, recordedAt: 30 });
  await addPathPoint(db, { latitude: 2, longitude: 2, recordedAt: 10 });
  await addPathPoint(db, { latitude: 3, longitude: 3, recordedAt: 20 });
  expect((await listPathPoints(db, 15)).map((point) => point.recordedAt)).toEqual([20, 30]);
});

test('reads default settings, then the saved value', async () => {
  const db = await freshDb();
  expect(await getSetting(db, 'backgroundTracking')).toBe(true);
  await setSetting(db, 'backgroundTracking', false);
  await setSetting(db, 'backgroundTracking', false);
  expect(await getSetting(db, 'backgroundTracking')).toBe(false);
  expect(await getSetting(db, 'onboardingDone')).toBe(false);
});

test('moves a cached place to its new area instead of failing on its id', async () => {
  const db = await freshDb();
  const museum = { id: 'osm:1', name: 'Musée', latitude: 0, longitude: 0, category: null };
  await replaceCachedPlaces(db, 'biscarrosse', [{ ...museum, areaId: 'biscarrosse' }], 1);
  await replaceCachedPlaces(db, 'landes', [{ ...museum, areaId: 'landes' }], 2);
  expect(await listCachedPlaces(db, 'landes')).toEqual([{ ...museum, areaId: 'landes' }]);
  expect(await listCachedPlaces(db, 'biscarrosse')).toEqual([]);
});

test('caches a whole department, over several insert statements', async () => {
  const db = await freshDb();
  const places = Array.from({ length: 1201 }, (_, i) => ({
    id: `osm:${i}`,
    areaId: 'landes',
    name: `Lieu ${String(i).padStart(4, '0')}`,
    latitude: 44,
    longitude: -1,
    category: null,
  }));
  await replaceCachedPlaces(db, 'landes', places, 1);
  const cached = await listCachedPlaces(db, 'landes');
  expect(cached).toHaveLength(1201);
  expect(cached.at(-1)).toEqual(places.at(-1));
});

test('replaces the cached places of one area only', async () => {
  const db = await freshDb();
  const place = (id: string, areaId: string) => ({
    id,
    areaId,
    name: id,
    latitude: 0,
    longitude: 0,
    category: null,
  });
  await replaceCachedPlaces(db, 'a', [place('a1', 'a'), place('a2', 'a')], 1);
  await replaceCachedPlaces(db, 'b', [place('b1', 'b')], 1);
  await replaceCachedPlaces(db, 'a', [place('a3', 'a')], 2);
  expect(await listCachedPlaces(db, 'a')).toEqual([place('a3', 'a')]);
  expect(await listCachedPlaces(db, 'b')).toEqual([place('b1', 'b')]);
});

test('keeps the recommended mark of a cached place', async () => {
  const db = await freshDb();
  const place = { areaId: 'helsinki', latitude: 60, longitude: 25, category: 'food' };
  await replaceCachedPlaces(
    db,
    'helsinki',
    [
      { ...place, id: 'detour/ekberg', name: 'Ekberg', recommended: true },
      { ...place, id: 'osm:1', name: 'Kiosque' },
    ],
    1,
  );
  const listed = await listPlacesWithDiscovery(db);
  expect(listed.map(({ id, recommended }) => [id, recommended])).toEqual([
    ['detour/ekberg', true],
    ['osm:1', false],
  ]);
});
