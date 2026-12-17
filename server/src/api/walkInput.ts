import { MAX_WALK_PIECES, MAX_WALK_POINTS, MAX_WALK_STOPS, type WalkStop } from '@discover/shared';

import {
  measure,
  measurePieces,
  parsePath,
  type WalkMetrics,
  type WalkPath,
} from './walkMetrics.ts';

const MAX_STOP_NAME = 80;
// About 10 m: enough to find the place again, not more (spec partage-voyage-cercle, rule 15).
const round4 = (value: number) => Math.round(value * 10_000) / 10_000;

export function parsePieces(value: unknown): WalkPath[] | null {
  // No piece at all is a trip shared without its route.
  if (!Array.isArray(value) || value.length > MAX_WALK_PIECES) return null;
  const pieces: WalkPath[] = [];
  for (const item of value) {
    const piece = parsePath(item);
    if (!piece) return null;
    pieces.push(piece);
  }
  const points = pieces.reduce((sum, piece) => sum + piece.length, 0);
  return points <= MAX_WALK_POINTS ? pieces : null;
}

function parseStop(value: unknown): WalkStop | null {
  if (typeof value !== 'object' || value === null) return null;
  const { name, position } = value as Record<string, unknown>;
  const [lon, lat] = (
    Array.isArray(position) && position.length === 2 ? position : []
  ) as unknown[];
  if (typeof name !== 'string' || typeof lon !== 'number' || typeof lat !== 'number') return null;
  const trimmed = name.trim();
  if (!trimmed || trimmed.length > MAX_STOP_NAME) return null;
  if (!Number.isFinite(lon) || !Number.isFinite(lat) || Math.abs(lon) > 180 || Math.abs(lat) > 90) {
    return null;
  }
  return { name: trimmed, position: [round4(lon), round4(lat)] };
}

// At least one place: a shared trip is its pages first, the route is optional.
export function parseStops(value: unknown): WalkStop[] | null {
  if (!Array.isArray(value) || value.length < 1 || value.length > MAX_WALK_STOPS) return null;
  const stops = value.map(parseStop);
  return stops.every((stop): stop is WalkStop => stop !== null) ? stops : null;
}

const MIN_NAME_LENGTH = 3;
const MAX_NAME_LENGTH = 80;

export interface NewWalk {
  name: string;
  // The column every client reads; for a trip, its longest piece, or nothing.
  path: WalkPath;
  pieces: WalkPath[] | null;
  stops: WalkStop[];
  metrics: WalkMetrics;
}

function field(body: unknown, name: string): unknown {
  return typeof body === 'object' && body !== null
    ? (body as Record<string, unknown>)[name]
    : undefined;
}

function longest(pieces: readonly WalkPath[]): WalkPath {
  return pieces.reduce<WalkPath>((best, piece) => (piece.length > best.length ? piece : best), []);
}

// A drawn walk sends { name, path }; a shared trip sends { name, pieces, stops }. Distance is always ours.
export function parseNewWalk(body: unknown): NewWalk | null {
  const name = field(body, 'name');
  if (typeof name !== 'string') return null;
  const trimmed = name.trim();
  if (trimmed.length < MIN_NAME_LENGTH || trimmed.length > MAX_NAME_LENGTH) return null;
  if (field(body, 'pieces') === undefined) {
    const path = parsePath(field(body, 'path'));
    const metrics = path && measure(path);
    return path && metrics ? { name: trimmed, path, pieces: null, stops: [], metrics } : null;
  }
  const pieces = parsePieces(field(body, 'pieces'));
  const stops = parseStops(field(body, 'stops'));
  const metrics = pieces && measurePieces(pieces);
  if (!pieces || !stops || !metrics) return null;
  return { name: trimmed, path: longest(pieces), pieces, stops, metrics };
}
