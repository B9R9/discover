import { migrate } from '@/db/migrations';
import { openTestDb } from '@/db/testDb';
import { alternateVoice, ambianceForCategory } from '@/features/audioWalk/ambiances';
import { formatMegabytes, localMediaPath } from '@/features/audioWalk/mediaCache';
import { readCachedCityPack, syncCityPack } from '@/features/city/cityPackSync';

test('syncCityPack stores bundle in SQLite and honours 304 Not Modified and offline fallback', async () => {
  const db = openTestDb();
  await migrate(db);

  const first = await syncCityPack(
    db,
    'helsinki',
    'https://api.example',
    async () =>
      new Response(JSON.stringify({ etag: '"v1"', data: { count: 57 } }), { status: 200 }),
  );
  expect(first.status).toBe('updated');
  expect(first.pack?.etag).toBe('"v1"');
  expect(first.pack?.payload).toEqual({ count: 57 });

  const unchanged = await syncCityPack(
    db,
    'helsinki',
    'https://api.example',
    async () => new Response(null, { status: 304 }),
  );
  expect(unchanged.status).toBe('unchanged');
  expect(unchanged.pack?.payload).toEqual({ count: 57 });

  const offline = await syncCityPack(db, 'helsinki', 'https://api.example', async () => {
    throw new Error('offline');
  });
  expect(offline.status).toBe('offline');
  expect((await readCachedCityPack(db, 'helsinki'))?.payload).toEqual({ count: 57 });
});

test('syncCityPack refuses to cache a payload rejected by the boundary validator', async () => {
  const db = openTestDb();
  await migrate(db);
  const result = await syncCityPack(
    db,
    'helsinki',
    'https://api.example',
    async () =>
      new Response(JSON.stringify({ etag: '"bad"', data: { places: 'invalid' } }), { status: 200 }),
    () => false,
  );
  expect(result.status).toBe('offline');
  expect(await readCachedCityPack(db, 'helsinki')).toBeNull();
});

test('mediaCache builds safe per-city/per-lang paths and formats megabytes', () => {
  expect(localMediaPath('helsinki', 'fr', 'hel-0.m4a')).toContain(
    'detour-media/helsinki/fr/hel-0.m4a',
  );
  expect(formatMegabytes(0)).toBe('0 Mo');
  expect(formatMegabytes(20_000)).toBe('< 0,1 Mo');
  expect(formatMegabytes(2.5 * 1024 * 1024)).toBe('2,5 Mo');
});

test('ambiances map POI categories and voices alternate cleanly female/male', () => {
  expect(ambianceForCategory('café')).toBe('cafe');
  expect(ambianceForCategory('marché')).toBe('market');
  expect(ambianceForCategory('plage')).toBe('harbor');
  expect(ambianceForCategory('culture')).toBe('hall');
  expect(alternateVoice(0)).toBe('f');
  expect(alternateVoice(1)).toBe('m');
  expect(alternateVoice(0, 'm')).toBe('m');
});
