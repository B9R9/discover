import type { Mood } from '@/features/places/guideMoods';
import type { GuidePlace } from '@/features/places/useGuidePlaces';

import { isInCity, type City } from './cities';

export interface WalkPackEntry {
  name: string;
  // JSON imports expose number[][] here; the validator checks that every item is a pair.
  waypoints: readonly (readonly number[])[];
}

export interface DestinationPackInput {
  places: readonly GuidePlace[];
  moods: readonly Mood[];
  walks?: readonly WalkPackEntry[];
}

function present(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function coordinate(value: readonly number[]): [number, number] | null {
  if (
    value.length !== 2 ||
    typeof value[0] !== 'number' ||
    typeof value[1] !== 'number' ||
    !Number.isFinite(value[0]) ||
    !Number.isFinite(value[1])
  ) {
    return null;
  }
  return [value[0], value[1]];
}

/** Returns human-readable errors instead of throwing, so a pack can be audited in one run. */
export function validateDestinationPack(city: City, pack: DestinationPackInput): string[] {
  const errors: string[] = [];
  const fail = (path: string, message: string) => errors.push(`${city.id}:${path}: ${message}`);
  const placeIds = new Set<string>();
  const knownPlaceIds = new Set<string>();

  pack.places.forEach((place, index) => {
    const path = `places[${index}]`;
    if (!present(place.id)) fail(`${path}.id`, 'id is required');
    else if (placeIds.has(place.id)) fail(`${path}.id`, `duplicate id ${place.id}`);
    else placeIds.add(place.id);
    if (present(place.id)) knownPlaceIds.add(place.id);
    for (const field of ['name', 'address', 'fr', 'en'] as const) {
      if (!present(place[field])) fail(`${path}.${field}`, `${field} is required`);
    }
    if (place.fi !== undefined && !present(place.fi)) fail(`${path}.fi`, 'fi must not be empty');
    if (!Number.isFinite(place.latitude) || !Number.isFinite(place.longitude)) {
      fail(path, 'coordinates must be finite numbers');
    } else if (!isInCity(city, [place.longitude, place.latitude])) {
      fail(path, `coordinates are outside ${city.name}`);
    }
    if (place.url && !place.url.startsWith('https://')) {
      fail(`${path}.url`, 'official URL must use HTTPS');
    }
  });

  const moodKeys = new Set<string>();
  pack.moods.forEach((mood, index) => {
    const path = `moods[${index}]`;
    if (!present(mood.key)) fail(`${path}.key`, 'key is required');
    else if (moodKeys.has(mood.key)) fail(`${path}.key`, `duplicate key ${mood.key}`);
    else moodKeys.add(mood.key);
    for (const field of ['fr', 'en', 'tip', 'hint'] as const) {
      if (!present(mood[field])) fail(`${path}.${field}`, `${field} is required`);
    }
    if (!Array.isArray(mood.ids) || mood.ids.length === 0) {
      fail(`${path}.ids`, 'at least one place is required');
    } else {
      for (const id of mood.ids) {
        if (!knownPlaceIds.has(id)) fail(`${path}.ids`, `unknown place ${id}`);
      }
    }
  });

  pack.walks?.forEach((walk, walkIndex) => {
    const path = `walks[${walkIndex}]`;
    if (!present(walk.name)) fail(`${path}.name`, 'name is required');
    if (walk.waypoints.length < 2) fail(`${path}.waypoints`, 'at least two points are required');
    walk.waypoints.forEach((point, pointIndex) => {
      const parsed = coordinate(point);
      if (!parsed) {
        fail(`${path}.waypoints[${pointIndex}]`, 'expected a finite [longitude, latitude] pair');
      } else if (!isInCity(city, parsed)) {
        fail(`${path}.waypoints[${pointIndex}]`, `point is outside ${city.name}`);
      }
    });
  });

  return errors;
}

/** Validates untrusted API or cache data without allowing malformed shapes to throw. */
export function isValidDestinationPack(city: City, value: unknown): value is DestinationPackInput {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Partial<DestinationPackInput>;
  if (!Array.isArray(candidate.places) || !Array.isArray(candidate.moods)) return false;
  if (candidate.walks !== undefined && !Array.isArray(candidate.walks)) return false;
  try {
    return validateDestinationPack(city, candidate as DestinationPackInput).length === 0;
  } catch {
    return false;
  }
}
