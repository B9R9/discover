import type { SharedWalk } from '@discover/shared';

// Editorial catalogue only. Keep the GPS at the real location, even outside the pilot.
export function isHelsinkiWalk(walk: Pick<SharedWalk, 'name' | 'pieces' | 'mine' | 'pseudo'>) {
  const start = walk.pieces[0]?.[0];
  if (!start || walk.mine || walk.pseudo !== null) return false;
  const [lon, lat] = start;
  return /\bHelsinki\b/i.test(walk.name) && lon >= 24.8 && lon <= 25.25 && lat >= 60.1 && lat <= 60.3;
}
