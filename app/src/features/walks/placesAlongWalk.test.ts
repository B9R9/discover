import { CITIES } from '@/features/city/cities';
import { getSharedWalks } from '@/features/demo/demoWalks';
import { GUIDES } from '@/features/places/useGuidePlaces';

import { placesAlongWalk } from './placesAlongWalk';

// Due east along the equator: 0.001 degree is about 111 m.
const walk = {
  pieces: [
    [
      [0, 0],
      [0.01, 0],
    ] as [number, number][],
  ],
};
const at = (longitude: number, latitude: number) => ({ longitude, latitude });

test('keeps what is near any part of the trail, not only its steps', () => {
  const middle = at(0.005, 0.001);
  const pastTheEnd = at(0.011, 0);
  const tooFar = at(0.005, 0.003);
  expect(placesAlongWalk([middle, tooFar, pastTheEnd], walk)).toEqual([middle, pastTheEnd]);
});

test('a walk in the centre keeps some places of the guide, not all', () => {
  const centre = getSharedWalks(CITIES.helsinki).find((w) => w.name.startsWith('Le centre'))!;
  const near = placesAlongWalk(GUIDES.helsinki ?? [], centre);
  expect(near.length).toBeGreaterThan(0);
  expect(near.length).toBeLessThan((GUIDES.helsinki ?? []).length);
});
