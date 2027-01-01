import { PLACE_CATEGORIES, type PlaceCategory } from '@discover/shared';

import { slugify } from '../collect/slugify.ts';
import type { Sql } from '../db.ts';

export interface RecommendedSeed {
  name: string;
  category: PlaceCategory;
  latitude: number;
  longitude: number;
  // Where the pick comes from (a guide, the venue's site): kept in the file for review, not stored.
  source: string;
}

export interface RecommendedFile {
  areaId: string;
  places: RecommendedSeed[];
}

export interface Candidate {
  id: string;
  name: string;
  distanceMeters: number;
}

// An OSM place this close with a matching name is the same place: flag it rather than add a twin.
export const MATCH_RADIUS_METERS = 250;

const isCategory = (value: unknown): value is PlaceCategory =>
  typeof value === 'string' && (PLACE_CATEGORIES as readonly string[]).includes(value);

function parsePlace(value: unknown): RecommendedSeed | null {
  if (typeof value !== 'object' || value === null) return null;
  const { name, category, latitude, longitude, source } = value as Record<string, unknown>;
  const valid =
    typeof name === 'string' &&
    name.trim().length > 0 &&
    isCategory(category) &&
    typeof latitude === 'number' &&
    Math.abs(latitude) <= 90 &&
    typeof longitude === 'number' &&
    Math.abs(longitude) <= 180 &&
    typeof source === 'string';
  return valid ? { name: name.trim(), category, latitude, longitude, source } : null;
}

// The whole file, or null when any place is malformed: half a list would silently drop picks.
export function parseRecommended(value: unknown): RecommendedFile | null {
  if (typeof value !== 'object' || value === null) return null;
  const { areaId, places } = value as Record<string, unknown>;
  if (typeof areaId !== 'string' || !Array.isArray(places)) return null;
  const parsed = places.map(parsePlace);
  return parsed.every((place) => place !== null) ? { areaId, places: parsed } : null;
}

// Words that say what a place is or link its name, not which one it is: "Musée de l'Orangerie" is
// not "Musée du Jeu de Paume", nor "Place des Vosges" the "Hôtel des Tournelles".
const GENERIC_WORDS = new Set(
  (
    'cafe coffee ravintola restaurant bistrot bouillon brasserie bar the les des aux chez ' +
    'musee galerie jardin jardins parc place rue tour marche piscine hammam cimetiere paris'
  ).split(' '),
);

// "Café Ekberg" and "Ekberg 1852" share "ekberg": compare the words, not the exact spelling.
function words(name: string): Set<string> {
  return new Set(
    slugify(name)
      .split('-')
      .filter((word) => word.length > 2 && !GENERIC_WORDS.has(word)),
  );
}

// The nearest candidate whose name shares a meaningful word with the pick.
export function matchPlace(
  seed: RecommendedSeed,
  candidates: readonly Candidate[],
): Candidate | null {
  const wanted = words(seed.name);
  return (
    [...candidates]
      .filter((candidate) => candidate.distanceMeters <= MATCH_RADIUS_METERS)
      .sort((a, b) => a.distanceMeters - b.distanceMeters)
      .find((candidate) => [...words(candidate.name)].some((word) => wanted.has(word))) ?? null
  );
}

// Replaces the picks of the area: flags the matching OSM place, or adds the place as a Détour place.
// Returns one line per place, to check the matches by eye.
export async function seedRecommended(sql: Sql, file: RecommendedFile): Promise<string[]> {
  return sql.begin(async (tx) => {
    const report: string[] = [];
    await tx`update places set recommended = false where area_id = ${file.areaId} and recommended`;
    const added: string[] = [];
    for (const seed of file.places) {
      const point = tx`ST_SetSRID(ST_MakePoint(${seed.longitude}, ${seed.latitude}), 4326)::geography`;
      const candidates = await tx<Candidate[]>`
        select id, name, ST_Distance(location, ${point}) as "distanceMeters"
        from places
        where area_id = ${file.areaId} and ST_DWithin(location, ${point}, ${MATCH_RADIUS_METERS})`;
      const match = matchPlace(seed, candidates);
      if (match) {
        await tx`update places set recommended = true where id = ${match.id}`;
        report.push(
          `${seed.name} -> ${match.name} (${match.id}, ${Math.round(match.distanceMeters)} m)`,
        );
        continue;
      }
      const id = `detour/${slugify(seed.name)}`;
      await tx`
        insert into places (id, area_id, name, location, category, source, recommended, updated_at)
        values (${id}, ${file.areaId}, ${seed.name}, ${point}, ${seed.category}, 'detour', true, now())
        on conflict (id) do update set name = excluded.name, location = excluded.location,
          category = excluded.category, recommended = true, updated_at = excluded.updated_at`;
      added.push(id);
      report.push(`${seed.name} -> added as ${id}`);
    }
    // A pick taken out of the file disappears, unless it was an OSM place (then only unflagged).
    await tx`
      delete from places
      where area_id = ${file.areaId} and source = 'detour' and id <> all(${tx.array(added)}::text[])`;
    return report;
  });
}
