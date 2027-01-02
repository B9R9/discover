import { migrate, MIGRATIONS } from './migrations';
import { openTestDb } from './testDb';

async function version(db: ReturnType<typeof openTestDb>): Promise<number | undefined> {
  return (await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version', []))
    ?.user_version;
}

test('migrates an empty database to the latest version', async () => {
  const db = openTestDb();
  await migrate(db);
  expect(await version(db)).toBe(MIGRATIONS.length);
  const tables = await db.getAllAsync<{ name: string }>(
    "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name",
    [],
  );
  expect(tables.map((table) => table.name)).toEqual([
    'areas_cache',
    'city_packs',
    'discovered_places',
    'owned_maps',
    'personal_places',
    'photos',
    'places_cache',
    'planner_items',
    'planner_lists',
    'privacy_zones',
    'settings',
    'taste_preferences',
    'trips',
    'walked_paths',
  ]);
});

test('upgrades an existing database without losing data', async () => {
  const db = openTestDb();
  await migrate(db);
  await db.runAsync("INSERT INTO owned_maps VALUES ('biscarrosse', 'free', 1)", []);

  const next = [...MIGRATIONS, 'ALTER TABLE owned_maps ADD COLUMN note TEXT'];
  await migrate(db, next);
  await migrate(db, next);

  expect(await version(db)).toBe(next.length);
  expect(await db.getAllAsync('SELECT area_id, note FROM owned_maps', [])).toEqual([
    { area_id: 'biscarrosse', note: null },
  ]);
});

test('rolls back a failing migration', async () => {
  const db = openTestDb();
  await migrate(db);
  const broken = [...MIGRATIONS, 'CREATE TABLE half (id INTEGER); NOT SQL'];
  await expect(migrate(db, broken)).rejects.toThrow();
  expect(await version(db)).toBe(MIGRATIONS.length);
  expect(
    await db.getFirstAsync("SELECT name FROM sqlite_master WHERE name = 'half'", []),
  ).toBeNull();
});

test('migration 4 keeps the spots created before genres existed', async () => {
  const db = openTestDb();
  await migrate(db, MIGRATIONS.slice(0, 3));
  await db.runAsync(
    "INSERT INTO photos (id, uri, latitude, longitude, accuracy, taken_at) VALUES (1, 'file:///p.jpg', 44.39, -1.16, 5, 1)",
    [],
  );
  await db.runAsync(
    "INSERT INTO personal_places VALUES ('personal:1', 'Banc', 44.39, -1.16, 'public', 1, 1)",
    [],
  );

  await migrate(db);

  expect(await db.getAllAsync('SELECT id, category FROM all_places', [])).toEqual([
    { id: 'personal:1', category: 'spot' },
  ]);
});

test('migration 6 keeps cached places, now under area_id, in all_places', async () => {
  const db = openTestDb();
  await migrate(db, MIGRATIONS.slice(0, 5));
  await db.runAsync(
    "INSERT INTO places_cache VALUES ('osm:node/1', 'biscarrosse', 'Musée', 44.39, -1.16, 'culture', 1)",
    [],
  );

  await migrate(db);

  expect(await db.getAllAsync('SELECT id, area_id FROM all_places', [])).toEqual([
    { id: 'osm:node/1', area_id: 'biscarrosse' },
  ]);
});
