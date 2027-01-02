import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';

import { handleDemoRequest } from './cityPackApi.ts';
import { initializeCityPackStore, saveCityPack } from './cityPackStore.ts';

const payload = { places: [{ id: 'por-0' }], moods: [], walks: [] };

function database(): DatabaseSync {
  const db = new DatabaseSync(':memory:');
  initializeCityPackStore(db);
  saveCityPack(db, 'porvoo', payload, 100);
  return db;
}

test('serves a city bundle and answers 304 when the ETag is unchanged', () => {
  const db = database();
  try {
    const first = handleDemoRequest(db, {
      method: 'GET',
      pathname: '/cities/porvoo/bundle',
    });
    assert.equal(first.status, 200);
    const body = first.body as { etag: string; data: typeof payload };
    assert.match(body.etag, /^"[a-f0-9]{64}"$/);
    assert.deepEqual(body.data, payload);
    assert.equal(first.headers.etag, body.etag);

    const unchanged = handleDemoRequest(db, {
      method: 'GET',
      pathname: '/cities/porvoo/bundle',
      ifNoneMatch: body.etag,
    });
    assert.equal(unchanged.status, 304);
    assert.equal(unchanged.body, null);
  } finally {
    db.close();
  }
});

test('keeps the demo API read-only and returns consistent errors', () => {
  const db = database();
  try {
    assert.equal(
      handleDemoRequest(db, { method: 'GET', pathname: '/cities/unknown/bundle' }).status,
      404,
    );
    assert.equal(
      handleDemoRequest(db, { method: 'POST', pathname: '/cities/porvoo/bundle' }).status,
      405,
    );
    assert.equal(handleDemoRequest(db, { method: 'GET', pathname: '/health' }).status, 200);
  } finally {
    db.close();
  }
});
