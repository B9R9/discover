import type { Area } from '@discover/shared';

import { isForSale, isUnlocked, listMaps, mapStatus } from './ownership';

const square = { type: 'MultiPolygon' as const, coordinates: [] };
const helsinki: Area = { id: 'helsinki', name: 'Helsinki', departmentId: null, boundary: square };

test('with no map for sale, a map comes with the app even when another one was claimed first', () => {
  const claimedElsewhere = [{ areaId: 'landes', source: 'free' as const, unlockedAt: 1 }];
  expect(mapStatus(helsinki, claimedElsewhere)).toBe('free');
  expect(isUnlocked(helsinki, [])).toBe(true);
});

test('with no map for sale, nothing is offered for sale', () => {
  const maps = listMaps([helsinki], []);
  expect(maps.filter((map) => isForSale(map, maps))).toEqual([]);
});
