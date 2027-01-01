import type { SharedWalk } from '@discover/shared';
import { GeoJSONSource, Layer } from '@maplibre/maplibre-react-native';
import { useMemo } from 'react';

import { useTheme } from '@/theme/useTheme';

function walkFeatures(walk: SharedWalk, selected: boolean): GeoJSON.Feature[] {
  const start = walk.path[0];
  const end = walk.path.at(-1);
  if (!start || !end || walk.path.length < 2) return [];
  return [
    {
      type: 'Feature',
      properties: { id: walk.id, name: walk.name, selected, kind: 'line' },
      geometry: { type: 'LineString', coordinates: walk.path },
    },
    {
      type: 'Feature',
      properties: { id: `${walk.id}-start`, kind: 'start', walkId: walk.id },
      geometry: { type: 'Point', coordinates: start },
    },
    {
      type: 'Feature',
      properties: { id: `${walk.id}-end`, kind: 'end', walkId: walk.id },
      geometry: { type: 'Point', coordinates: end },
    },
  ];
}

// The walks on the main map: trail, green start, red end. To put inside a Map.
export function WalkLayers({
  walks,
  selectedId,
}: {
  walks: readonly SharedWalk[];
  selectedId: string | null;
}) {
  const { colors } = useTheme();
  const walksGeoJSON = useMemo(
    (): GeoJSON.FeatureCollection => ({
      type: 'FeatureCollection',
      features: walks.flatMap((walk) => walkFeatures(walk, walk.id === selectedId)),
    }),
    [walks, selectedId],
  );

  return (
    <>
      <GeoJSONSource id="walks" data={walksGeoJSON} />
      <Layer
        id="walks-outline"
        type="line"
        source="walks"
        filter={['==', ['get', 'kind'], 'line']}
        layout={{ 'line-cap': 'round', 'line-join': 'round' }}
        paint={{
          'line-color': '#FFFFFF',
          'line-width': ['case', ['==', ['get', 'selected'], true], 10, 8],
          'line-opacity': 0.9,
        }}
      />
      <Layer
        id="walks-line"
        type="line"
        source="walks"
        filter={['==', ['get', 'kind'], 'line']}
        layout={{ 'line-cap': 'round', 'line-join': 'round' }}
        paint={{
          'line-color': ['case', ['==', ['get', 'selected'], true], colors.stamp, '#E8590C'],
          'line-width': ['case', ['==', ['get', 'selected'], true], 6, 4],
          'line-opacity': 1,
        }}
      />
      <Layer
        id="walk-start"
        type="circle"
        source="walks"
        filter={['==', ['get', 'kind'], 'start']}
        paint={{
          'circle-radius': 14,
          'circle-color': '#2E9E4F',
          'circle-stroke-width': 3,
          'circle-stroke-color': '#FFFFFF',
        }}
      />
      <Layer
        id="walk-end"
        type="circle"
        source="walks"
        filter={['==', ['get', 'kind'], 'end']}
        paint={{
          'circle-radius': 14,
          'circle-color': '#D63031',
          'circle-stroke-width': 3,
          'circle-stroke-color': '#FFFFFF',
        }}
      />
    </>
  );
}
