import { MAX_WALK_POINTS, type WalkStop } from '@discover/shared';

import type { PrivacyZone } from '@/db/privacyZones';
import type { TripPlaceDetail } from '@/db/trips';
import type { GeoPoint } from '@/db/types';
import type { PathPoint } from '@/db/walkedPaths';
import { limitPoints, type Stop } from '@/features/walks/snapWalk';
import { distanceMeters } from '@/lib/geo';

import { shareableRoute, type HiddenCircle } from './shareRoute';

// Rule 5: around a place left out, the route is cut too, so nobody guesses a stop there.
const LEFT_OUT_RADIUS_METERS = 200;

export interface SharePlace extends TripPlaceDetail {
  // Rule 14: a place inside a private zone is never shared.
  private: boolean;
}

export interface TripShare {
  pieces: Stop[][];
  stops: WalkStop[];
  meters: number;
}

const toStop = ({ latitude, longitude }: GeoPoint): Stop => [longitude, latitude];
// Rule 15: about 10 m, enough to find the place again. The server rounds too.
const round4 = (value: number) => Math.round(value * 10_000) / 10_000;

function inZone(point: GeoPoint, zones: readonly PrivacyZone[]): boolean {
  return zones.some((zone) => distanceMeters(point, zone.shiftedCenter) <= zone.radiusMeters);
}

export function sharePlaces(
  places: readonly TripPlaceDetail[],
  zones: readonly PrivacyZone[],
): SharePlace[] {
  return places.map((place) => ({ ...place, private: inZone(place, zones) }));
}

// The server takes at most MAX_WALK_POINTS in all: each piece gives up points in proportion to its size.
function fitPoints(pieces: Stop[][]): Stop[][] {
  const total = pieces.reduce((sum, piece) => sum + piece.length, 0);
  if (total <= MAX_WALK_POINTS) return pieces;
  return pieces.map((piece) =>
    limitPoints(piece, Math.max(2, Math.floor((piece.length * MAX_WALK_POINTS) / total) - 1)),
  );
}

function piecesLength(pieces: readonly Stop[][]): number {
  let meters = 0;
  for (const piece of pieces) {
    for (let i = 1; i < piece.length; i++) {
      const [a, b] = [piece[i - 1]!, piece[i]!];
      meters += distanceMeters(
        { longitude: a[0], latitude: a[1] },
        { longitude: b[0], latitude: b[1] },
      );
    }
  }
  return meters;
}

// What leaves the phone when a trip is shared with friends: the chosen places, and the route if asked, cut
// around private zones and around the places left out.
export function buildTripShare(
  points: readonly PathPoint[],
  places: readonly SharePlace[],
  chosen: ReadonlySet<string>,
  withRoute: boolean,
  zones: readonly PrivacyZone[],
  random: () => number = Math.random,
): TripShare {
  const shared = places.filter((place) => !place.private && chosen.has(place.id));
  const stops = shared.map((place) => ({
    name: place.name,
    position: [round4(place.longitude), round4(place.latitude)] as Stop,
  }));
  if (!withRoute) return { pieces: [], stops, meters: 0 };
  const hidden: HiddenCircle[] = [
    ...zones.map((zone) => ({ center: zone.shiftedCenter, radiusMeters: zone.radiusMeters })),
    ...places
      .filter((place) => !shared.includes(place))
      .map((place) => ({ center: place, radiusMeters: LEFT_OUT_RADIUS_METERS })),
  ];
  const pieces = fitPoints(
    shareableRoute(points, hidden, random).map((piece) => piece.map(toStop)),
  );
  return { pieces, stops, meters: piecesLength(pieces) };
}
