import {
  Asset,
  AssetField,
  getPermissionsAsync,
  MediaType,
  Query,
  requestPermissionsAsync,
} from 'expo-media-library';

import type { GalleryPhoto } from './galleryPhoto';

const PAGE = 100;
// A first import stays quick on a cheap phone; a bigger period is imported in several goes.
export const MAX_PHOTOS = 2000;

export type GalleryAccess = 'granted' | 'denied' | 'blocked';

function toAccess(response: { granted: boolean; canAskAgain: boolean }): GalleryAccess {
  if (response.granted) return 'granted';
  return response.canAskAgain ? 'denied' : 'blocked';
}

export async function checkGalleryAccess(): Promise<GalleryAccess> {
  return toAccess(await getPermissionsAsync(false, ['photo']));
}

export async function askGalleryAccess(): Promise<GalleryAccess> {
  return toAccess(await requestPermissionsAsync(false, ['photo']));
}

// EXIF rationals come as numbers or as "num/den" strings depending on the phone.
export function readAccuracy(exif: Record<string, unknown>): number | null {
  const value = exif.GPSHPositioningError;
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value !== 'string') return null;
  const [num, den = '1'] = value.split('/');
  const result = Number(num) / Number(den);
  return Number.isFinite(result) ? result : null;
}

async function readOne(asset: Asset): Promise<GalleryPhoto | null> {
  const takenAt = await asset.getCreationTime();
  if (takenAt === null) return null;
  const [uri, location, exif] = await Promise.all([
    asset.getUri(),
    asset.getLocation().catch(() => null),
    asset.getExif().catch((): Record<string, unknown> => ({})),
  ]);
  return {
    assetId: asset.id,
    uri,
    takenAt,
    position: location && { latitude: location.latitude, longitude: location.longitude },
    accuracyMeters: readAccuracy(exif as Record<string, unknown>),
  };
}

// Reads date and position of the photos taken in [from, to], on the phone; nothing leaves it.
export async function readGalleryPhotos(
  from: number,
  to: number,
  onProgress: (read: number) => void,
  isStopped: () => boolean,
): Promise<GalleryPhoto[]> {
  const photos: GalleryPhoto[] = [];
  for (let offset = 0; offset < MAX_PHOTOS && !isStopped(); offset += PAGE) {
    const page = await new Query()
      .eq(AssetField.MEDIA_TYPE, MediaType.IMAGE)
      .gte(AssetField.CREATION_TIME, from)
      .lte(AssetField.CREATION_TIME, to)
      .orderBy({ key: AssetField.CREATION_TIME, ascending: true })
      .limit(PAGE)
      .offset(offset)
      .exe();
    for (const asset of page) {
      if (isStopped()) break;
      const photo = await readOne(asset).catch(() => null);
      if (photo) photos.push(photo);
      onProgress(photos.length);
    }
    if (page.length < PAGE) break;
  }
  return photos;
}
