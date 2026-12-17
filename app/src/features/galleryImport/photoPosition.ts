import type { GeoPoint } from '@/db/types';
import { distanceMeters } from '@/lib/geo';

import type { GalleryPhoto, PositionStatus } from './galleryPhoto';

const MAX_ACCURACY_METERS = 100;
// Faster than a plane between both neighbours: the fix is a GPS glitch, not a trip.
const MAX_SPEED_KMH = 300;

function isValidCoordinate({ latitude, longitude }: GeoPoint): boolean {
  if (latitude === 0 && longitude === 0) return false;
  return Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180;
}

function speedKmh(a: GalleryPhoto, b: GalleryPhoto): number {
  if (!a.position || !b.position) return 0;
  const hours = Math.abs(b.takenAt - a.takenAt) / 3_600_000;
  const km = distanceMeters(a.position, b.position) / 1000;
  return hours === 0 ? (km > 0.1 ? Infinity : 0) : km / hours;
}

function isIsolatedJump(
  prev: GalleryPhoto | undefined,
  photo: GalleryPhoto,
  next: GalleryPhoto | undefined,
) {
  if (!prev?.position || !next?.position) return false;
  return speedKmh(prev, photo) > MAX_SPEED_KMH && speedKmh(photo, next) > MAX_SPEED_KMH;
}

// Classifies each photo of a list sorted by time (spec import-galerie, rules 11, 13 and 31).
export function classifyPositions(
  photos: readonly GalleryPhoto[],
  isInsideMap: (point: GeoPoint) => boolean,
): PositionStatus[] {
  return photos.map((photo, index) => {
    const { position, accuracyMeters } = photo;
    if (!position) return 'missing';
    if (!isValidCoordinate(position)) return 'doubtful';
    if (accuracyMeters !== null && accuracyMeters > MAX_ACCURACY_METERS) return 'doubtful';
    if (isIsolatedJump(photos[index - 1], photo, photos[index + 1])) return 'doubtful';
    return isInsideMap(position) ? 'ok' : 'outside';
  });
}
