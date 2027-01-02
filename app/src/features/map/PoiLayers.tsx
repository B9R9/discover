import { GeoJSONSource, Layer, type GeoJSONSourceRef } from '@maplibre/maplibre-react-native';
import type { Ref } from 'react';

import type { ThemeColors } from '@/theme/tokens';

export const POI_CLUSTER_RADIUS = 48;
export const POI_CLUSTER_MAX_ZOOM = 15;
export const CITY_CLUSTER_MIN_POINTS = 20;

interface PoiLayersProps {
  data: GeoJSON.FeatureCollection;
  colors: ThemeColors;
  sourceRef?: Ref<GeoJSONSourceRef>;
}

// POIs of the main map. MapLibre does the screen-space grouping as the camera zooms.
export function PoiLayers({ data, colors, sourceRef }: PoiLayersProps) {
  return (
    <GeoJSONSource
      ref={sourceRef}
      id="pois"
      data={data}
      cluster
      clusterRadius={POI_CLUSTER_RADIUS}
      clusterMaxZoom={POI_CLUSTER_MAX_ZOOM}
    >
      <Layer
        id="poi-cluster"
        type="circle"
        filter={['has', 'point_count']}
        paint={{
          'circle-radius': [
            'step',
            ['get', 'point_count'],
            15,
            10,
            19,
            CITY_CLUSTER_MIN_POINTS,
            23,
          ],
          'circle-color': [
            'case',
            ['>=', ['get', 'point_count'], CITY_CLUSTER_MIN_POINTS],
            colors.ink,
            colors.stamp,
          ],
          'circle-stroke-color': colors.paperLight,
          'circle-stroke-width': 3,
        }}
      />
      <Layer
        id="poi-cluster-count"
        type="symbol"
        filter={['has', 'point_count']}
        layout={{
          'text-field': ['get', 'point_count_abbreviated'],
          'text-font': ['Noto Sans Bold'],
          'text-size': 13,
          'text-allow-overlap': true,
          'text-ignore-placement': true,
        }}
        paint={{ 'text-color': colors.onStamp }}
      />
      <Layer
        id="poi-halo"
        type="circle"
        filter={['!', ['has', 'point_count']]}
        paint={{
          'circle-radius': 16,
          'circle-color': colors.paperLight,
          'circle-stroke-width': 1.5,
          'circle-stroke-color': colors.ink,
          'circle-opacity': 0.9,
        }}
      />
      <Layer
        id="poi-icons"
        type="symbol"
        filter={['!', ['has', 'point_count']]}
        layout={{
          'icon-image': ['get', 'icon'],
          'icon-size': 0.3,
          'icon-allow-overlap': true,
          'icon-ignore-placement': true,
        }}
      />
      <Layer
        id="poi-selected"
        type="circle"
        filter={['all', ['!', ['has', 'point_count']], ['==', ['get', 'selected'], true]]}
        paint={{
          'circle-radius': 24,
          'circle-color': 'rgba(0,0,0,0)',
          'circle-stroke-width': 3,
          'circle-stroke-color': colors.stamp,
        }}
      />
    </GeoJSONSource>
  );
}
