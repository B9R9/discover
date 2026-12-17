import assert from 'node:assert/strict';
import { test } from 'node:test';

import { isOpenArea, OPEN_DEPARTMENTS } from './openAreas.ts';

test('Helsinki is the only open map', () => {
  assert.deepEqual(OPEN_DEPARTMENTS, ['helsinki']);
  assert.equal(isOpenArea({ id: 'helsinki', departmentId: null }), true);
  assert.equal(isOpenArea({ id: 'landes', departmentId: null }), false);
});

test('a big city is open with its department', () => {
  const bordeaux = { id: 'gironde-bordeaux', departmentId: 'gironde' };
  assert.equal(isOpenArea(bordeaux, ['gironde']), true);
  assert.equal(isOpenArea(bordeaux, ['landes']), false);
});
