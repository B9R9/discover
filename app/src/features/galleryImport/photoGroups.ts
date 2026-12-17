import type { GeoPoint } from '@/db/types';
import { distanceMeters } from '@/lib/geo';

import type { GalleryPhoto } from './galleryPhoto';

const GROUP_DISTANCE_METERS = 100;
const GROUP_GAP_MS = 2 * 3_600_000;

export interface PhotoGroup {
  photos: GalleryPhoto[];
  center: GeoPoint;
  startsAt: number;
  endsAt: number;
}

function centerOf(photos: readonly GalleryPhoto[]): GeoPoint {
  let latitude = 0;
  let longitude = 0;
  for (const { position } of photos) {
    latitude += position?.latitude ?? 0;
    longitude += position?.longitude ?? 0;
  }
  return { latitude: latitude / photos.length, longitude: longitude / photos.length };
}

function isNear(a: GalleryPhoto, b: GalleryPhoto): boolean {
  if (!a.position || !b.position) return false;
  if (Math.abs(a.takenAt - b.takenAt) > GROUP_GAP_MS) return false;
  return distanceMeters(a.position, b.position) <= GROUP_DISTANCE_METERS;
}

// Rule 9: photos within 100 m and 2 h of each other share a group, chained step by step.
export function groupPhotos(photos: readonly GalleryPhoto[]): PhotoGroup[] {
  const placed = photos.filter((photo) => photo.position).sort((a, b) => a.takenAt - b.takenAt);
  const parent = placed.map((_, index) => index);
  const root = (i: number): number => {
    while (parent[i] !== i) i = parent[i] = parent[parent[i]!]!;
    return i;
  };
  for (let i = 0; i < placed.length; i++) {
    // Sorted by time: once the gap passes 2 h, no later photo can join i.
    for (
      let j = i + 1;
      j < placed.length && placed[j]!.takenAt - placed[i]!.takenAt <= GROUP_GAP_MS;
      j++
    ) {
      if (isNear(placed[i]!, placed[j]!)) parent[root(j)] = root(i);
    }
  }
  const byRoot = new Map<number, GalleryPhoto[]>();
  placed.forEach((photo, index) => {
    const key = root(index);
    byRoot.set(key, [...(byRoot.get(key) ?? []), photo]);
  });
  return [...byRoot.values()].map((group) => ({
    photos: group,
    center: centerOf(group),
    startsAt: group[0]!.takenAt,
    endsAt: group[group.length - 1]!.takenAt,
  }));
}
