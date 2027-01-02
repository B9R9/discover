import { migrate } from '@/db/migrations';
import { openTestDb } from '@/db/testDb';

import { CITIES } from './cities';
import { readCachedCityPack, saveCityPack } from './cityPackSync';
import {
  deleteCityPack,
  downloadCityPack,
  isCityPackDeleted,
  setCityPackDeleted,
} from './cityPackStorage';

test('deleteCityPack removes only the selected pack and blocks its automatic sync', async () => {
  const db = openTestDb();
  await migrate(db);
  await saveCityPack(db, 'helsinki', '"h"', { places: [], moods: [], walks: [] });
  await saveCityPack(db, 'paris', '"p"', { places: [], moods: [], walks: [] });

  await deleteCityPack(db, 'helsinki');

  expect(await readCachedCityPack(db, 'helsinki')).toBeNull();
  expect(await readCachedCityPack(db, 'paris')).not.toBeNull();
  expect(await isCityPackDeleted(db, 'helsinki')).toBe(true);
  expect(await isCityPackDeleted(db, 'paris')).toBe(false);
});

test('downloadCityPack clears the deletion block only after a valid pack arrives', async () => {
  const db = openTestDb();
  await migrate(db);
  const previous = process.env.EXPO_PUBLIC_CITY_PACK_API_URL;
  process.env.EXPO_PUBLIC_CITY_PACK_API_URL = 'https://demo.example';
  try {
    await setCityPackDeleted(db, 'porvoo', true);
    const failed = await downloadCityPack(db, CITIES.porvoo, async () => {
      throw new Error('offline');
    });
    expect(failed.status).toBe('offline');
    expect(await isCityPackDeleted(db, 'porvoo')).toBe(true);

    const downloaded = await downloadCityPack(
      db,
      CITIES.porvoo,
      async () =>
        new Response(JSON.stringify({ etag: '"v1"', data: { places: [], moods: [], walks: [] } }), {
          status: 200,
        }),
    );
    expect(downloaded.status).toBe('updated');
    expect(await isCityPackDeleted(db, 'porvoo')).toBe(false);
    expect(await readCachedCityPack(db, 'porvoo')).not.toBeNull();
  } finally {
    if (previous === undefined) delete process.env.EXPO_PUBLIC_CITY_PACK_API_URL;
    else process.env.EXPO_PUBLIC_CITY_PACK_API_URL = previous;
  }
});
