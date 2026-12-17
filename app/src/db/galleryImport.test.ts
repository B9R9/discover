import { startTrip, stopTrip } from '@/features/trips/trips';

import {
  listImportedAssetIds,
  recordImportedDiscoveries,
  type ImportedDiscovery,
} from './galleryImport';
import { migrate } from './migrations';
import { openTestDb } from './testDb';
import { listTripDiscoveries } from './trips';
import type { Db } from './types';

async function freshDb(): Promise<Db> {
  const db = openTestDb();
  await migrate(db);
  return db;
}

function found(placeId: string, assetId: string, takenAt: number): ImportedDiscovery {
  return {
    placeId,
    assetId,
    uri: `content://media/${assetId}`,
    position: { latitude: 60.17, longitude: 24.95 },
    accuracy: null,
    takenAt,
  };
}

test('imported places are filed in the trip running when the photo was taken', async () => {
  const db = await freshDb();
  const trip = await startTrip(db, 'Été', 1000);
  await stopTrip(db, 'now', 5000);
  await recordImportedDiscoveries(db, [found('osm:1', 'a', 2000), found('osm:2', 'b', 9000)]);

  expect(await listTripDiscoveries(db, trip.id)).toEqual([{ discoveredAt: 2000 }]);
  expect(await listImportedAssetIds(db)).toEqual(new Set(['a', 'b']));
  expect(
    await db.getFirstAsync("SELECT source, accuracy FROM photos WHERE asset_id = 'a'", []),
  ).toEqual({ source: 'gallery', accuracy: -1 });
});

test('a batch is all or nothing', async () => {
  const db = await freshDb();
  await recordImportedDiscoveries(db, [found('osm:1', 'a', 1000)]);
  // osm:1 is already discovered: the whole second batch is refused.
  await expect(
    recordImportedDiscoveries(db, [found('osm:2', 'b', 2000), found('osm:1', 'c', 3000)]),
  ).rejects.toThrow();
  expect(await listImportedAssetIds(db)).toEqual(new Set(['a']));
});
