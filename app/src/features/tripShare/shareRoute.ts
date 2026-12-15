import type { GeoPoint } from '@/db/types';
import type { PathPoint } from '@/db/walkedPaths';
import { simplify, walkRuns } from '@/features/fog/paths';
import { distanceMeters } from '@/lib/geo';

// Spec partage-voyage-cercle, rules 10 to 13: what a shared route may say, and what it never says.
const SHARE_SIMPLIFY_METERS = 15;
const TRIM_MIN_METERS = 300;
const TRIM_SPREAD_METERS = 300;
// Shorter pieces say little about the walk and much about where it was cut.
const MIN_PIECE_METERS = 50;

export interface HiddenCircle {
  center: GeoPoint;
  radiusMeters: number;
}

type Piece = GeoPoint[];

function inside(point: GeoPoint, circles: readonly HiddenCircle[]): boolean {
  return circles.some((c) => distanceMeters(point, c.center) <= c.radiusMeters);
}

// Splits a line wherever it enters a hidden circle; the points inside are dropped.
function cutOut(line: readonly GeoPoint[], circles: readonly HiddenCircle[]): Piece[] {
  const pieces: Piece[] = [];
  let current: Piece = [];
  for (const point of line) {
    if (inside(point, circles)) {
      if (current.length) pieces.push(current);
      current = [];
    } else current.push(point);
  }
  if (current.length) pieces.push(current);
  return pieces;
}

function lengthOf(piece: readonly GeoPoint[]): number {
  let meters = 0;
  for (let i = 1; i < piece.length; i++) meters += distanceMeters(piece[i - 1]!, piece[i]!);
  return meters;
}

// Drops the first `meters` of the route, across pieces if needed.
function trimStart(pieces: readonly Piece[], meters: number): Piece[] {
  let left = meters;
  const out: Piece[] = [];
  for (const piece of pieces) {
    if (left <= 0) {
      out.push(piece);
      continue;
    }
    let i = 1;
    for (; i < piece.length && left > 0; i++) left -= distanceMeters(piece[i - 1]!, piece[i]!);
    if (left <= 0) out.push(piece.slice(i - 1));
  }
  return out;
}

function trimEnd(pieces: readonly Piece[], meters: number): Piece[] {
  const reversed = pieces.map((piece) => [...piece].reverse()).reverse();
  return trimStart(reversed, meters)
    .map((piece) => [...piece].reverse())
    .reverse();
}

const trimLength = (random: () => number) => TRIM_MIN_METERS + random() * TRIM_SPREAD_METERS;

// The trip's route as it may leave the phone: no time, no transport, nothing near a hidden circle, start and end
// shortened by a random 300 to 600 m so neither says where the walk began, simplified to 15 m.
export function shareableRoute(
  points: readonly PathPoint[],
  hidden: readonly HiddenCircle[],
  random: () => number = Math.random,
): GeoPoint[][] {
  const lines = walkRuns(points).map((run) =>
    run.points.map(({ latitude, longitude }) => ({ latitude, longitude })),
  );
  const cut = lines.flatMap((line) => cutOut(line, hidden));
  const trimmed = trimEnd(trimStart(cut, trimLength(random)), trimLength(random));
  return trimmed
    .map((piece) => simplify(piece, SHARE_SIMPLIFY_METERS))
    .filter((piece) => piece.length >= 2 && lengthOf(piece) >= MIN_PIECE_METERS);
}
