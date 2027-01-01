import type { SharedWalk } from '@discover/shared';

import { walkStartingAt } from './walkStartingAt';

const walk = (id: string, latitude: number) =>
  ({ id, path: [[24.95, latitude]] }) as unknown as SharedWalk;
const here = { longitude: 24.95, latitude: 60.17 };

test('finds the closest walk that starts at the place', () => {
  const walks = [walk('near', 60.1704), walk('here', 60.17), walk('far', 60.18)];
  expect(walkStartingAt(walks, here)?.id).toBe('here');
});

test('ignores a walk that starts further away', () => {
  expect(walkStartingAt([walk('far', 60.171)], here)).toBeNull();
});
