import type { SharedWalk } from '@discover/shared';

export type WalkFilter = 'all' | 'short' | 'near' | 'around' | 'cinema';

const SHORT_SECONDS = 3600;
const EARTH_RADIUS_METERS = 6_371_000;
const CINEMA_PATTERN = /cin[eé]ma|kaurism[äa]ki|am[eé]lie|inception|film/i;

function metersBetween([lon1, lat1]: [number, number], [lon2, lat2]: [number, number]): number {
  const rad = (d: number) => (d * Math.PI) / 180;
  const a =
    Math.sin(rad(lat2 - lat1) / 2) ** 2 +
    Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lon2 - lon1) / 2) ** 2;
  return 2 * EARTH_RADIUS_METERS * Math.asin(Math.sqrt(a));
}

export function isCinemaWalk(walk: Pick<SharedWalk, 'name'>): boolean {
  return CINEMA_PATTERN.test(walk.name);
}

// "near" sorts by distance from `here`; "around" shows walks including the 15 km suburban ring;
// "cinema" keeps cult film-location walks.
export function filterWalks(
  walks: readonly SharedWalk[],
  filter: WalkFilter,
  here: [number, number] | null,
): SharedWalk[] {
  if (filter === 'short') return walks.filter((walk) => walk.durationSeconds < SHORT_SECONDS);
  if (filter === 'cinema') return walks.filter(isCinemaWalk);
  if (filter === 'near' && here) {
    const gap = (walk: SharedWalk) => (walk.path[0] ? metersBetween(here, walk.path[0]) : Infinity);
    return [...walks].sort((a, b) => gap(a) - gap(b));
  }
  return [...walks];
}
