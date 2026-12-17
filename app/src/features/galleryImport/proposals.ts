import type { CachedPlace } from '@/db/placesCache';
import type { GeoPoint } from '@/db/types';
import { distanceMeters } from '@/lib/geo';

import type { GalleryPhoto } from './galleryPhoto';
import { groupPhotos } from './photoGroups';
import { classifyPositions } from './photoPosition';
import { MATCH_METERS, matchPlace } from './placeMatch';

export interface ImportProposal {
  place: CachedPlace;
  photos: GalleryPhoto[];
  // The photo nearest the place: it is the one that proves the visit, and the one the place keeps.
  cover: GalleryPhoto & { position: GeoPoint };
}

export interface ImportResult {
  proposals: ImportProposal[];
  read: number;
  alreadyImported: number;
  alreadyDiscovered: number;
  withoutPosition: number;
  doubtful: number;
  outside: number;
  unknownPlace: number;
}

function nearest(photos: readonly GalleryPhoto[], place: GeoPoint) {
  let best: (GalleryPhoto & { position: GeoPoint }) | null = null;
  let bestDistance = Infinity;
  for (const photo of photos) {
    if (!photo.position) continue;
    const distance = distanceMeters(photo.position, place);
    if (distance < bestDistance)
      [best, bestDistance] = [{ ...photo, position: photo.position }, distance];
  }
  return best && bestDistance <= MATCH_METERS ? best : null;
}

// Turns gallery photos into places to validate. Nothing is discovered here: the user ticks, then validates.
export function buildProposals(
  photos: readonly GalleryPhoto[],
  places: readonly CachedPlace[],
  isInsideMap: (point: GeoPoint) => boolean,
  importedAssetIds: ReadonlySet<string>,
): ImportResult {
  const fresh = photos.filter((photo) => !importedAssetIds.has(photo.assetId));
  fresh.sort((a, b) => a.takenAt - b.takenAt);
  const statuses = classifyPositions(fresh, isInsideMap);
  const count = (status: string) => statuses.filter((s) => s === status).length;
  const placeById = new Map(places.map((place) => [place.id, place]));
  const matchable = places.map(({ id, latitude, longitude }) => ({
    id,
    position: { latitude, longitude },
  }));
  const byPlace = new Map<string, GalleryPhoto[]>();
  let unknownPlace = 0;
  let alreadyDiscovered = 0;

  const usable = fresh.filter((_, index) => statuses[index] === 'ok');
  for (const group of groupPhotos(usable)) {
    const { placeId } = matchPlace(group.center, matchable);
    const place = placeId ? placeById.get(placeId) : undefined;
    if (!place) unknownPlace += 1;
    else if (place.discovered) alreadyDiscovered += 1;
    // Rule 5: two visits to the same place make one proposal.
    else byPlace.set(place.id, [...(byPlace.get(place.id) ?? []), ...group.photos]);
  }

  const proposals: ImportProposal[] = [];
  for (const [placeId, placePhotos] of byPlace) {
    const place = placeById.get(placeId);
    const cover = place && nearest(placePhotos, place);
    if (place && cover) proposals.push({ place, photos: placePhotos, cover });
    else unknownPlace += 1;
  }
  proposals.sort((a, b) => a.cover.takenAt - b.cover.takenAt);

  return {
    proposals,
    read: photos.length,
    alreadyImported: photos.length - fresh.length,
    alreadyDiscovered,
    withoutPosition: count('missing'),
    doubtful: count('doubtful'),
    outside: count('outside'),
    unknownPlace,
  };
}
