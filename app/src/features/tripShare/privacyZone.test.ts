import { migrate } from '@/db/migrations';
import { listPrivacyZones } from '@/db/privacyZones';
import { openTestDb } from '@/db/testDb';
import { distanceMeters } from '@/lib/geo';

import { hideAround, shiftCenter } from './privacyZone';

const HOME = { latitude: 60.17, longitude: 24.94 };

test('the shifted center stays within a third of the radius', () => {
  for (const r of [0, 0.3, 0.99]) {
    const shifted = shiftCenter(HOME, 800, () => r);
    expect(distanceMeters(HOME, shifted)).toBeLessThanOrEqual(800 / 3 + 0.5);
  }
  expect(
    distanceMeters(
      HOME,
      shiftCenter(HOME, 800, () => 1),
    ),
  ).toBeGreaterThan(260);
});

test('a zone is stored on the phone with its shifted center', async () => {
  const db = openTestDb();
  await migrate(db);
  await hideAround(db, HOME, 800, '  Maison ', 1000, () => 1);
  const [zone] = await listPrivacyZones(db);
  expect(zone).toMatchObject({ center: HOME, radiusMeters: 800, name: 'Maison' });
  expect(distanceMeters(HOME, zone!.shiftedCenter)).toBeGreaterThan(260);
});
