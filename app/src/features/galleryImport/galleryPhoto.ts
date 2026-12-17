import type { GeoPoint } from '@/db/types';

// What the import knows about one gallery photo: read on the device, never sent anywhere.
export interface GalleryPhoto {
  assetId: string;
  // The gallery's own address of the picture: Détour keeps this reference, never a copy.
  uri: string;
  takenAt: number;
  position: GeoPoint | null;
  accuracyMeters: number | null;
}

export type PositionStatus = 'ok' | 'missing' | 'doubtful' | 'outside';
