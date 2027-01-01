import { GeoJSONSource, Layer } from '@maplibre/maplibre-react-native';
import { useMemo } from 'react';

// The way to a place or to the start of a walk, in blue. To put inside a Map.
export function UserRouteLayers({ route }: { route: [number, number][] }) {
  const userRouteGeoJSON = useMemo((): GeoJSON.FeatureCollection => {
    return {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          properties: { kind: 'user-route' },
          geometry: { type: 'LineString', coordinates: route },
        },
        {
          type: 'Feature',
          properties: { kind: 'user-route-start' },
          geometry: { type: 'Point', coordinates: route[0]! },
        },
        {
          type: 'Feature',
          properties: { kind: 'user-route-end' },
          geometry: { type: 'Point', coordinates: route.at(-1)! },
        },
      ],
    };
  }, [route]);

  return (
    <>
      <GeoJSONSource id="user-route" data={userRouteGeoJSON} />
      <Layer
        id="user-route-outline"
        type="line"
        source="user-route"
        filter={['==', ['get', 'kind'], 'user-route']}
        layout={{ 'line-cap': 'round', 'line-join': 'round' }}
        paint={{ 'line-color': '#FFFFFF', 'line-width': 8, 'line-opacity': 0.9 }}
      />
      <Layer
        id="user-route-line"
        type="line"
        source="user-route"
        filter={['==', ['get', 'kind'], 'user-route']}
        layout={{ 'line-cap': 'round', 'line-join': 'round' }}
        paint={{ 'line-color': '#1E88E5', 'line-width': 5, 'line-opacity': 1 }}
      />
      <Layer
        id="user-route-start"
        type="circle"
        source="user-route"
        filter={['==', ['get', 'kind'], 'user-route-start']}
        paint={{
          'circle-radius': 8,
          'circle-color': '#1E88E5',
          'circle-stroke-width': 2,
          'circle-stroke-color': '#FFFFFF',
        }}
      />
      <Layer
        id="user-route-end"
        type="circle"
        source="user-route"
        filter={['==', ['get', 'kind'], 'user-route-end']}
        paint={{
          'circle-radius': 8,
          'circle-color': '#D63031',
          'circle-stroke-width': 2,
          'circle-stroke-color': '#FFFFFF',
        }}
      />
    </>
  );
}
