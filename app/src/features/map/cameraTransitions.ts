import type { CameraRef } from '@maplibre/maplibre-react-native';
import { AccessibilityInfo } from 'react-native';

import type { Country, Destination } from '@/features/city/destinations';

export async function flyToDestination(
  camera: CameraRef | null,
  destination: Pick<Destination, 'center'>,
  zoom = 13,
): Promise<void> {
  if (!camera) return;
  const reduced = await AccessibilityInfo.isReduceMotionEnabled().catch(() => false);
  camera.flyTo({
    center: destination.center,
    zoom,
    duration: reduced ? 0 : 850,
  });
}

export async function flyToCountry(
  camera: CameraRef | null,
  country: Pick<Country, 'center' | 'zoom'>,
): Promise<void> {
  if (!camera) return;
  const reduced = await AccessibilityInfo.isReduceMotionEnabled().catch(() => false);
  camera.flyTo({
    center: country.center,
    zoom: country.zoom,
    duration: reduced ? 0 : 900,
  });
}
