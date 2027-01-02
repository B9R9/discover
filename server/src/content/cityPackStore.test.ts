import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';

import { initializeCityPackStore, saveCityPack } from './cityPackStore.ts';

test('saveCityPack stores JSON and updates the same city without a duplicate', () => {
  const db = new DatabaseSync(':memory:');
  try {
    initializeCityPackStore(db);
    const first = { places: [{ id: 'por-0' }], moods: [], walks: [] };
    const etag = saveCityPack(db, 'porvoo', first, 100);

    assert.match(etag, /^[a-f0-9]{64}$/);
    const row = db
      .prepare('SELECT city_id, etag, payload_json, updated_at FROM city_packs')
      .get() as { city_id: string; etag: string; payload_json: string; updated_at: number };
    assert.equal(row.city_id, 'porvoo');
    assert.equal(row.etag, etag);
    assert.equal(row.updated_at, 100);
    assert.deepEqual(JSON.parse(row.payload_json), first);

    const second = { ...first, places: [{ id: 'por-0' }, { id: 'por-1' }] };
    saveCityPack(db, 'porvoo', second, 200);
    const rows = db.prepare('SELECT payload_json, updated_at FROM city_packs').all() as {
      payload_json: string;
      updated_at: number;
    }[];
    assert.equal(rows.length, 1);
    assert.equal(rows[0]?.updated_at, 200);
    assert.deepEqual(JSON.parse(rows[0]?.payload_json ?? ''), second);
  } finally {
    db.close();
  }
});
