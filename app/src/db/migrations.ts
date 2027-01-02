import type { Db } from './types';

// Append only: never edit a migration that has shipped. Index + 1 is the schema version.
export const MIGRATIONS: readonly string[] = [
  `
  CREATE TABLE photos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    uri TEXT NOT NULL,
    latitude REAL NOT NULL,
    longitude REAL NOT NULL,
    accuracy REAL NOT NULL,
    taken_at INTEGER NOT NULL
  );
  CREATE TABLE discovered_places (
    place_id TEXT PRIMARY KEY,
    discovered_at INTEGER NOT NULL,
    path TEXT NOT NULL,
    photo_id INTEGER NOT NULL REFERENCES photos(id)
  );
  CREATE TABLE owned_maps (
    city_id TEXT PRIMARY KEY,
    source TEXT NOT NULL CHECK (source IN ('free', 'purchased')),
    unlocked_at INTEGER NOT NULL
  );
  CREATE TABLE walked_paths (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    latitude REAL NOT NULL,
    longitude REAL NOT NULL,
    recorded_at INTEGER NOT NULL
  );
  CREATE INDEX walked_paths_recorded_at ON walked_paths(recorded_at);
  CREATE TABLE places_cache (
    id TEXT PRIMARY KEY,
    city_id TEXT NOT NULL,
    name TEXT NOT NULL,
    latitude REAL NOT NULL,
    longitude REAL NOT NULL,
    category TEXT,
    updated_at INTEGER NOT NULL
  );
  CREATE INDEX places_cache_city_id ON places_cache(city_id);
  `,
  `
  CREATE TABLE settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );
  `,
  // Personal places live apart from places_cache, which the server data replaces.
  `
  CREATE TABLE personal_places (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    latitude REAL NOT NULL,
    longitude REAL NOT NULL,
    -- public: a spot or a place open to anyone (viewpoint, nature, shop), may go to the community later.
    -- private: someone's home, may only ever be shared with chosen friends.
    visibility TEXT NOT NULL CHECK (visibility IN ('public', 'private')),
    created_at INTEGER NOT NULL,
    photo_id INTEGER NOT NULL REFERENCES photos(id)
  );
  CREATE INDEX personal_places_created_at ON personal_places(created_at);
  CREATE VIEW all_places AS
    SELECT id, city_id, name, latitude, longitude, category FROM places_cache
    UNION ALL
    SELECT id, 'personal', name, latitude, longitude,
      CASE visibility WHEN 'public' THEN 'spot' ELSE 'personal' END
    FROM personal_places;
  `,
  `
  ALTER TABLE personal_places ADD COLUMN genre TEXT;
  DROP VIEW all_places;
  CREATE VIEW all_places AS
    SELECT id, city_id, name, latitude, longitude, category FROM places_cache
    UNION ALL
    SELECT id, 'personal', name, latitude, longitude,
      CASE visibility WHEN 'public' THEN COALESCE(genre, 'spot') ELSE 'personal' END
    FROM personal_places;
  `,
  // City boundaries from the server, so the phone finds its city without sending its position.
  `
  CREATE TABLE cities_cache (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    boundary TEXT NOT NULL,
    updated_at INTEGER NOT NULL
  );
  `,
  // Maps are now departments and big cities. Cached places keep their ids and positions
  // (the fog needs them offline); the next sync moves them to their new area.
  `
  DROP TABLE cities_cache;
  CREATE TABLE areas_cache (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    department_id TEXT,
    boundary TEXT NOT NULL,
    updated_at INTEGER NOT NULL
  );
  ALTER TABLE places_cache RENAME COLUMN city_id TO area_id;
  DROP INDEX places_cache_city_id;
  CREATE INDEX places_cache_area_id ON places_cache(area_id);
  ALTER TABLE owned_maps RENAME COLUMN city_id TO area_id;
  `,
  // Trips (spec voyage-demarrer-arreter): a label on a period, never a new map or fog. The walked path of a trip is
  // read by period, so walked_paths does not change; discoveries keep the trip they were made in.
  `
  CREATE TABLE trips (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('active', 'ended')),
    started_at INTEGER NOT NULL,
    started_tz TEXT NOT NULL,
    ended_at INTEGER,
    end_reason TEXT CHECK (end_reason IN ('manual', 'manual_last_place')),
    created_at INTEGER NOT NULL
  );
  CREATE UNIQUE INDEX trips_one_active ON trips(status) WHERE status = 'active';
  ALTER TABLE discovered_places ADD COLUMN trip_id TEXT REFERENCES trips(id) ON DELETE SET NULL;
  `,
  // Gallery import (spec import-galerie): a photo can be a reference to a gallery picture instead of a file
  // the app took. asset_id keeps one gallery picture from being imported twice.
  `
  ALTER TABLE photos ADD COLUMN source TEXT NOT NULL DEFAULT 'camera' CHECK (source IN ('camera', 'gallery'));
  ALTER TABLE photos ADD COLUMN asset_id TEXT;
  CREATE UNIQUE INDEX photos_asset_id ON photos(asset_id) WHERE asset_id IS NOT NULL;
  `,
  // Private zones (spec partage-voyage-cercle): never leave the phone. The shifted center, drawn once at creation,
  // is the one used to cut shared routes, so the hole in a route is not centered on the home.
  `
  CREATE TABLE privacy_zones (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    latitude REAL NOT NULL,
    longitude REAL NOT NULL,
    shifted_latitude REAL NOT NULL,
    shifted_longitude REAL NOT NULL,
    radius_m INTEGER NOT NULL CHECK (radius_m IN (400, 800, 1500)),
    name TEXT,
    created_at INTEGER NOT NULL
  );
  `,
  // A trip forgotten for 14 days stops on its own (spec voyage 3.6). The check on end_reason cannot change in
  // SQLite without rebuilding the table, so the automatic stop is its own flag; notice_pending says the
  // "stopped on its own" sheet has not been shown yet.
  `
  ALTER TABLE trips ADD COLUMN auto_ended INTEGER NOT NULL DEFAULT 0;
  ALTER TABLE trips ADD COLUMN notice_pending INTEGER NOT NULL DEFAULT 0;
  `,
  // Places picked by Détour, for the "recommended only" filter. Personal places are never recommended.
  `
  ALTER TABLE places_cache ADD COLUMN recommended INTEGER NOT NULL DEFAULT 0;
  DROP VIEW all_places;
  CREATE VIEW all_places AS
    SELECT id, area_id, name, latitude, longitude, category, recommended FROM places_cache
    UNION ALL
    SELECT id, 'personal', name, latitude, longitude,
      CASE visibility WHEN 'public' THEN COALESCE(genre, 'spot') ELSE 'personal' END, 0
    FROM personal_places;
  `,
  // Lightweight city packs (POIs, metadata, ETag) cached locally so the binary stays lean.
  `
  CREATE TABLE city_packs (
    city_id TEXT PRIMARY KEY,
    etag TEXT NOT NULL DEFAULT '',
    payload_json TEXT NOT NULL,
    updated_at INTEGER NOT NULL
  );
  `,
  // Travel planner / agenda (feat/travel-planner): 100% local SQLite, never sent to the server.
  `
  CREATE TABLE planner_lists (
    id TEXT PRIMARY KEY,
    city_id TEXT NOT NULL,
    title TEXT NOT NULL,
    start_date TEXT,
    end_date TEXT,
    created_at INTEGER NOT NULL
  );
  CREATE TABLE planner_items (
    id TEXT PRIMARY KEY,
    list_id TEXT NOT NULL REFERENCES planner_lists(id) ON DELETE CASCADE,
    day_index INTEGER,
    item_type TEXT NOT NULL CHECK (item_type IN ('place', 'walk', 'event', 'feast')),
    target_id TEXT NOT NULL,
    title TEXT NOT NULL,
    position INTEGER NOT NULL,
    note TEXT NOT NULL DEFAULT '',
    done_at INTEGER
  );
  CREATE INDEX planner_items_list_id ON planner_items(list_id);
  `,
  // On-device taste preferences (feat/personalized-events): never sent to any server.
  `
  CREATE TABLE taste_preferences (
    key TEXT PRIMARY KEY,
    weight INTEGER NOT NULL CHECK (weight IN (-1, 1)),
    updated_at INTEGER NOT NULL
  );
  `,
];

export async function migrate(db: Db, migrations: readonly string[] = MIGRATIONS): Promise<void> {
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version', []);
  const current = row?.user_version ?? 0;
  for (const [index, sql] of migrations.slice(current).entries()) {
    await db.execAsync('BEGIN');
    try {
      await db.execAsync(sql);
      await db.execAsync(`PRAGMA user_version = ${current + index + 1}`);
      await db.execAsync('COMMIT');
    } catch (error) {
      await db.execAsync('ROLLBACK');
      throw error;
    }
  }
}
