import { GeoJSONSource, Layer, type GeoJSONSourceRef } from '@maplibre/maplibre-react-native';
import { useRef } from 'react';

import { readMarkerPress } from '@/features/map/markerPress';

import type { NearbyPlace } from '@/features/places/nearbyPlaces';
import type { RouteState } from '@/features/places/useWalkingRoute';
import type { ThemeColors } from '@/theme/tokens';

const EMPTY: GeoJSON.FeatureCollection = { type: 'FeatureCollection', features: [] };
// Liberty (OpenFreeMap) serves these glyphs; another font name would draw no text at all.
const PILE_FONT = ['Noto Sans Bold'];
// Markers closer than this many pixels merge into a pile that shows how many places it holds.
const PILE_RADIUS = 40;
// From this zoom on, every place has its own marker again.
const PILE_MAX_ZOOM = 16;

// Only discovered places get a marker: an undiscovered one never shows where it is.
function discoveredMarkers(
  places: NearbyPlace[],
  selectedId: string | null,
): GeoJSON.FeatureCollection {
  const features: GeoJSON.Feature[] = [];
  for (const place of places) {
    if (!place.discovered) continue;
    const { longitude, latitude } = place.position;
    features.push({
      type: 'Feature',
      properties: { placeId: place.id, selected: place.id === selectedId },
      geometry: { type: 'Point', coordinates: [longitude, latitude] },
    });
  }
  return { type: 'FeatureCollection', features };
}

export function PlaceLayers({
  places,
  route,
  selectedId,
  colors,
  onSelect,
  onOpenPile,
}: {
  places: NearbyPlace[];
  route: RouteState;
  selectedId: string | null;
  colors: ThemeColors;
  onSelect: (placeId: string) => void;
  onOpenPile: (center: [number, number], zoom: number) => void;
}) {
  const source = useRef<GeoJSONSourceRef>(null);

  async function handlePress(features: GeoJSON.Feature[]) {
    const press = readMarkerPress(features);
    if (press?.kind === 'place') onSelect(press.placeId);
    if (press?.kind !== 'pile') return;
    const zoom = await source.current?.getClusterExpansionZoom(press.clusterId);
    if (zoom !== undefined) onOpenPile(press.center, zoom);
  }

  return (
    <>
      <GeoJSONSource id="route" data={route?.kind === 'route' ? route.route.line : EMPTY}>
        <Layer
          type="line"
          id="route-line"
          layout={{ 'line-cap': 'round', 'line-join': 'round' }}
          // Dotted stamp-red trail (charter): near-zero dashes with round caps read as dots.
          paint={{ 'line-color': colors.stamp, 'line-width': 5, 'line-dasharray': [0.1, 2] }}
        />
      </GeoJSONSource>
      <GeoJSONSource
        ref={source}
        id="discovered-places"
        data={discoveredMarkers(places, selectedId)}
        cluster
        clusterRadius={PILE_RADIUS}
        clusterMaxZoom={PILE_MAX_ZOOM - 1}
        onPress={(event) => void handlePress(event.nativeEvent.features)}
      >
        <Layer
          type="circle"
          id="discovered-pile"
          filter={['has', 'point_count']}
          paint={{
            // Pile: solid stamp-red disc, a little bigger when it holds more places.
            'circle-color': colors.stamp,
            'circle-radius': ['step', ['get', 'point_count'], 15, 10, 19, 50, 23],
            'circle-stroke-color': colors.paperLight,
            'circle-stroke-width': 3,
          }}
        />
        <Layer
          type="symbol"
          id="discovered-pile-count"
          filter={['has', 'point_count']}
          layout={{
            'text-field': ['get', 'point_count_abbreviated'],
            'text-font': PILE_FONT,
            'text-size': 13,
            'text-allow-overlap': true,
          }}
          paint={{ 'text-color': colors.onStamp }}
        />
        <Layer
          type="circle"
          id="discovered-place"
          filter={['!', ['has', 'point_count']]}
          paint={{
            // Marker: paper disc with a stamp-red ring; the chosen one is solid red.
            'circle-color': ['case', ['get', 'selected'], colors.stamp, colors.paperLight],
            'circle-radius': 11,
            'circle-stroke-color': colors.stamp,
            'circle-stroke-width': 3,
          }}
        />
      </GeoJSONSource>
    </>
  );
}
