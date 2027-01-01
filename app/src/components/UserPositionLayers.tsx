import { GeoJSONSource, Layer } from '@maplibre/maplibre-react-native';

import type { Stop } from '@/features/walks/snapWalk';

// The user: a blue dot and its halo. To put inside a Map.
export function UserPositionLayers({ position }: { position: Stop }) {
  const data: GeoJSON.Feature = {
    type: 'Feature',
    properties: {},
    geometry: { type: 'Point', coordinates: position },
  };
  return (
    <GeoJSONSource id="user-position" data={data}>
      <Layer
        id="user-position-halo"
        type="circle"
        paint={{ 'circle-radius': 20, 'circle-color': 'rgba(30,136,229,0.2)' }}
      />
      <Layer
        id="user-position-dot"
        type="circle"
        paint={{
          'circle-radius': 8,
          'circle-color': '#1E88E5',
          'circle-stroke-width': 3,
          'circle-stroke-color': '#FFFFFF',
        }}
      />
    </GeoJSONSource>
  );
}
