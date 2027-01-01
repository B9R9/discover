import { GeoJSONSource, Layer } from '@maplibre/maplibre-react-native';
import { useMemo } from 'react';

import type { EventVenue } from '@/features/events/cityEvents';
import { useTheme } from '@/theme/useTheme';

// The layer that answers to a tap, for queryRenderedFeatures.
export const EVENT_VENUE_LAYER = 'event-venue-halo';

interface EventVenueLayersProps {
  venues: readonly EventVenue[];
  selectedId: string | null;
}

// Concert halls, museums and galleries with something on, next to the places of the guide.
export function EventVenueLayers({ venues, selectedId }: EventVenueLayersProps) {
  const { colors } = useTheme();
  const data = useMemo(
    () => ({
      type: 'FeatureCollection' as const,
      features: venues.map(({ id, longitude, latitude }) => ({
        type: 'Feature' as const,
        properties: { id, selected: id === selectedId },
        geometry: { type: 'Point' as const, coordinates: [longitude, latitude] },
      })),
    }),
    [venues, selectedId],
  );
  return (
    <>
      <GeoJSONSource id="event-venues" data={data} />
      <Layer
        id={EVENT_VENUE_LAYER}
        type="circle"
        source="event-venues"
        paint={{
          'circle-radius': ['case', ['==', ['get', 'selected'], true], 20, 15],
          'circle-color': colors.lantern,
          'circle-stroke-width': ['case', ['==', ['get', 'selected'], true], 3, 1.5],
          'circle-stroke-color': colors.ink,
        }}
      />
      <Layer
        id="event-venue-icon"
        type="symbol"
        source="event-venues"
        layout={{
          'icon-image': 'poi-event',
          'icon-size': 0.28,
          'icon-allow-overlap': true,
          'icon-ignore-placement': true,
        }}
      />
    </>
  );
}
