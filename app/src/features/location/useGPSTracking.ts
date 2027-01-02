import * as Location from 'expo-location';
import { useEffect, useState } from 'react';

export interface GPSPosition {
  latitude: number;
  longitude: number;
  heading: number | null; // direction de déplacement en degrés
  accuracy: number | null;
}

// Suit la position GPS en temps réel sans dépendre de la DB.
// Demande la permission au premier appel.
export function useGPSTracking(enabled: boolean): {
  position: GPSPosition | null;
  permissionGranted: boolean | null;
  requestPermission: () => Promise<void>;
} {
  const [position, setPosition] = useState<GPSPosition | null>(null);
  const [permissionGranted, setPermissionGranted] = useState<boolean | null>(null);

  const requestPermission = async () => {
    const { granted } = await Location.requestForegroundPermissionsAsync();
    setPermissionGranted(granted);
  };

  useEffect(() => {
    if (!enabled) return;
    let subscription: Location.LocationSubscription | undefined;
    let cancelled = false;

    async function start() {
      const { granted } = await Location.getForegroundPermissionsAsync();
      if (!granted) {
        setPermissionGranted(false);
        return;
      }
      setPermissionGranted(true);
      subscription = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.BestForNavigation,
          timeInterval: 1000,
          distanceInterval: 1,
        },
        (loc) => {
          if (cancelled) return;
          setPosition({
            latitude: loc.coords.latitude,
            longitude: loc.coords.longitude,
            heading:
              loc.coords.heading !== null && loc.coords.heading >= 0 ? loc.coords.heading : null,
            accuracy: loc.coords.accuracy,
          });
        },
      );
      if (cancelled) subscription.remove();
    }

    start().catch(console.warn);
    return () => {
      cancelled = true;
      subscription?.remove();
    };
  }, [enabled]);

  return { position, permissionGranted, requestPermission };
}
