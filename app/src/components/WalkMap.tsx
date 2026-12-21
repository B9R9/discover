import { Camera, GeoJSONSource, Layer, Map, type CameraRef } from '@maplibre/maplibre-react-native';
import { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { DEFAULT_CENTER, DEFAULT_ZOOM } from '@/features/map/mapStyle';
import type { Stop } from '@/features/walks/snapWalk';

import { MapLoading } from './MapLoading';

// Style OpenStreetMap (même que la carte principale)
const OSM_STYLE = {
  version: 8,
  sources: {
    osm: {
      type: 'raster',
      tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
      tileSize: 256,
      attribution: '© OpenStreetMap contributors',
    },
  },
  layers: [
    {
      id: 'osm',
      type: 'raster',
      source: 'osm',
      minzoom: 0,
      maxzoom: 19,
    },
  ],
};

const EMPTY: GeoJSON.GeoJSON = { type: 'FeatureCollection', features: [] };

function bounds(points: readonly Stop[]): [number, number, number, number] | null {
  if (points.length === 0) return null;
  const lons = points.map(([lon]) => lon);
  const lats = points.map(([, lat]) => lat);
  return [
    Math.min(...lons) - 0.003,
    Math.min(...lats) - 0.003,
    Math.max(...lons) + 0.003,
    Math.max(...lats) + 0.003,
  ];
}

interface WalkMapProps {
  // The walk, drawn as lines: one for a drawn walk, several pieces for a shared trip (never joined).
  pieces: readonly (readonly Stop[])[];
  // Dots: the points the user puts down while drawing, or the places of a shared trip.
  stops?: readonly Stop[];
  onPress?: (point: Stop) => void;
  // Where to look when there is no walk yet (drawing).
  start?: Stop | null;
  // The user, shown as a dot. With `follow`, the camera stays on them.
  position?: Stop | null;
  follow?: boolean;
}

// Carte de balade avec le design de la carte principale :
// style OSM, contour blanc + ligne orange, points départ (vert) / arrivée (rouge).
export function WalkMap({
  pieces,
  stops = [],
  onPress,
  start = null,
  position = null,
  follow = false,
}: WalkMapProps) {
  const camera = useRef<CameraRef>(null);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [initial] = useState(() => bounds([...pieces.flat(), ...stops]));

  useEffect(() => {
    if (follow && position) camera.current?.jumpTo({ center: position });
  }, [follow, position]);

  // Stopping the follow brings the whole walk back into view.
  const wasFollowing = useRef(false);
  useEffect(() => {
    if (wasFollowing.current && !follow && initial)
      camera.current?.fitBounds(initial, { duration: 600 });
    wasFollowing.current = follow;
  }, [follow, initial]);

  // GeoJSON des tracés (lignes) et points (départ/arrivée + stops)
  const walkGeoJSON = useMemo(() => {
    const drawn = pieces.filter((piece) => piece.length > 1);
    const features: GeoJSON.Feature[] = [];
    drawn.forEach((piece, i) => {
      features.push({
        type: 'Feature',
        properties: { kind: 'line', index: i },
        geometry: {
          type: 'LineString',
          coordinates: piece.map((p) => [p[0], p[1]]),
        },
      });
      // Point de départ (vert) et arrivée (rouge) pour chaque piece
      const start = piece[0];
      const end = piece[piece.length - 1];
      features.push({
        type: 'Feature',
        properties: { kind: 'start' },
        geometry: { type: 'Point', coordinates: [start[0], start[1]] },
      });
      features.push({
        type: 'Feature',
        properties: { kind: 'end' },
        geometry: { type: 'Point', coordinates: [end[0], end[1]] },
      });
    });
    // Stops additionnels (étapes)
    stops.forEach((stop) => {
      features.push({
        type: 'Feature',
        properties: { kind: 'stop' },
        geometry: { type: 'Point', coordinates: [stop[0], stop[1]] },
      });
    });
    return { type: 'FeatureCollection', features } as GeoJSON.FeatureCollection;
  }, [pieces, stops]);

  // Position utilisateur
  const userGeoJSON = useMemo(() => {
    if (!position) return EMPTY;
    return {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          properties: { kind: 'user' },
          geometry: { type: 'Point', coordinates: [position[0], position[1]] },
        },
      ],
    } as GeoJSON.FeatureCollection;
  }, [position]);

  return (
    <View style={styles.fill}>
      <Map
        style={styles.fill}
        mapStyle={OSM_STYLE}
        logo={false}
        compass={false}
        onDidFinishLoadingMap={() => setLoaded(true)}
        onDidFailLoadingMap={() => setFailed(true)}
        onPress={(event) => onPress?.([event.nativeEvent.lngLat[0], event.nativeEvent.lngLat[1]])}
      >
        <Camera
          ref={camera}
          initialViewState={
            initial
              ? { bounds: initial }
              : start
                ? { center: start, zoom: 14 }
                : { center: DEFAULT_CENTER, zoom: DEFAULT_ZOOM }
          }
        />
        <GeoJSONSource id="walk" data={walkGeoJSON}>
          {/* Contour blanc des tracés */}
          <Layer
            type="line"
            id="walk-outline"
            filter={['==', ['get', 'kind'], 'line']}
            layout={{ 'line-cap': 'round', 'line-join': 'round' }}
            paint={{ 'line-color': '#FFFFFF', 'line-width': 8, 'line-opacity': 0.9 }}
          />
          {/* Ligne orange des tracés */}
          <Layer
            type="line"
            id="walk-line"
            filter={['==', ['get', 'kind'], 'line']}
            layout={{ 'line-cap': 'round', 'line-join': 'round' }}
            paint={{ 'line-color': '#E8590C', 'line-width': 4, 'line-opacity': 1 }}
          />
          {/* Points de départ (vert) */}
          <Layer
            type="circle"
            id="walk-start"
            filter={['==', ['get', 'kind'], 'start']}
            paint={{
              'circle-radius': 10,
              'circle-color': '#2E9E4F',
              'circle-stroke-width': 2,
              'circle-stroke-color': '#FFFFFF',
            }}
          />
          {/* Points d'arrivée (rouge) */}
          <Layer
            type="circle"
            id="walk-end"
            filter={['==', ['get', 'kind'], 'end']}
            paint={{
              'circle-radius': 10,
              'circle-color': '#D63031',
              'circle-stroke-width': 2,
              'circle-stroke-color': '#FFFFFF',
            }}
          />
          {/* Points d'étape */}
          <Layer
            type="circle"
            id="walk-stop"
            filter={['==', ['get', 'kind'], 'stop']}
            paint={{
              'circle-radius': 6,
              'circle-color': '#FFFFFF',
              'circle-stroke-width': 2,
              'circle-stroke-color': '#E8590C',
            }}
          />
        </GeoJSONSource>
        {/* Position utilisateur (point bleu) */}
        <GeoJSONSource id="user" data={userGeoJSON}>
          <Layer
            type="circle"
            id="user-halo"
            paint={{
              'circle-radius': 20,
              'circle-color': 'rgba(30,136,229,0.2)',
            }}
          />
          <Layer
            type="circle"
            id="user-dot"
            paint={{
              'circle-radius': 8,
              'circle-color': '#1E88E5',
              'circle-stroke-width': 3,
              'circle-stroke-color': '#FFFFFF',
            }}
          />
        </GeoJSONSource>
      </Map>
      {!loaded && <MapLoading failed={failed} />}
    </View>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
