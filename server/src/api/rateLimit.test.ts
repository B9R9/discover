import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createRateLimiter } from './rateLimit.ts';

test('refuses past the limit, then allows again in the next window', () => {
  let time = 0;
  const limiter = createRateLimiter(2, 1000, () => time);
  assert.equal(limiter.allow('a'), true);
  assert.equal(limiter.allow('a'), true);
  assert.equal(limiter.allow('a'), false);
  assert.equal(limiter.allow('b'), true);
  time = 1000;
  assert.equal(limiter.allow('a'), true);
});
