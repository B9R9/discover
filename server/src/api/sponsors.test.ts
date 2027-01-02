import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { createStaticSponsorsProvider, sponsorsRoute } from './sponsors.ts';

describe('sponsorsRoute', () => {
  it('returns city-scoped editorial sponsors without requiring auth or GPS', async () => {
    const res = await sponsorsRoute('GET', '/cities/helsinki/sponsors');
    assert.ok(res);
    assert.equal(res.status, 200);
    assert.ok('sponsors' in res.body);
    assert.equal(res.body.cityId, 'helsinki');
    assert.equal(res.body.sponsors.length, 1);
    assert.equal(res.body.sponsors[0]?.badge, 'Sponsorisé');
  });

  it('returns empty list for unknown city and 405 for non-GET', async () => {
    const empty = await sponsorsRoute('GET', '/cities/porvoo/sponsors');
    assert.ok(empty);
    assert.equal(empty.status, 200);
    assert.ok('sponsors' in empty.body);
    assert.equal(empty.body.sponsors.length, 0);

    const badMethod = await sponsorsRoute('POST', '/cities/helsinki/sponsors');
    assert.ok(badMethod);
    assert.equal(badMethod.status, 405);
  });

  it('supports custom fake provider for tests and returns null for unrelated paths', async () => {
    const fake = createStaticSponsorsProvider({
      turku: [
        {
          id: 'tku-1',
          cityId: 'turku',
          title: 'Aura River',
          subtitle: 'Local pick',
          ctaLabel: 'Open',
          url: 'https://example.com',
          badge: 'Sponsorisé',
        },
      ],
    });
    const res = await sponsorsRoute('GET', '/cities/turku/sponsors', fake);
    assert.ok(res && 'sponsors' in res.body);
    assert.equal(res.body.sponsors[0]?.id, 'tku-1');

    const ignored = await sponsorsRoute('GET', '/areas');
    assert.equal(ignored, null);
  });
});
