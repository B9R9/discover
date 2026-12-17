import type { PrivacyZone } from '@/db/privacyZones';
import type { PathPoint } from '@/db/walkedPaths';
import { distanceMeters } from '@/lib/geo';

import { buildTripShare, sharePlaces } from './tripShare';

const START = { latitude: 60.16, longitude: 24.94 };
const walk: PathPoint[] = Array.from({ length: 300 }, (_, i) => ({
  latitude: START.latitude + i * 0.0001,
  longitude: START.longitude,
  recordedAt: i * 10_000,
}));
const place = (id: string, dLat: number) => ({
  id,
  name: id,
  latitude: START.latitude + dLat,
  longitude: START.longitude,
});
const home: PrivacyZone = {
  id: 1,
  center: { latitude: START.latitude + 0.02, longitude: START.longitude },
  shiftedCenter: { latitude: START.latitude + 0.02, longitude: START.longitude },
  radiusMeters: 400,
  name: null,
};

test('a place in a private zone is never shared, a left-out place cuts the route', () => {
  const places = sharePlaces(
    [place('tori', 0.01), place('cafe', 0.015), place('home', 0.02)],
    [home],
  );
  expect(places.map((p) => p.private)).toEqual([false, false, true]);
  const share = buildTripShare(walk, places, new Set(['tori', 'home']), true, [home], () => 0);
  expect(share.stops).toEqual([{ name: 'tori', position: [24.94, 60.17] }]);
  const cafe = { latitude: START.latitude + 0.015, longitude: START.longitude };
  for (const [longitude, latitude] of share.pieces.flat()) {
    expect(distanceMeters({ latitude, longitude }, cafe)).toBeGreaterThan(200);
    expect(distanceMeters({ latitude, longitude }, home.shiftedCenter)).toBeGreaterThan(400);
  }
  expect(share.meters).toBeGreaterThan(500);
});

test('without the route, only the places leave', () => {
  const places = sharePlaces([place('tori', 0.01)], []);
  expect(buildTripShare(walk, places, new Set(['tori']), false, [])).toEqual({
    pieces: [],
    stops: [{ name: 'tori', position: [24.94, 60.17] }],
    meters: 0,
  });
});
