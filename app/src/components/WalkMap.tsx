import { Camera, GeoJSONSource, Layer, Map, type CameraRef } from '@maplibre/maplibre-react-native';
import { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { OSM_STYLE } from '@/features/demo/demoMap';
import { DEFAULT_CENTER, DEFAULT_ZOOM } from '@/features/map/mapStyle';
import type { RoutedClip } from '@/features/audioWalk/useWalkClips';
import { pathBounds } from '@/features/walks/pathBounds';
import type { Stop } from '@/features/walks/snapWalk';

import { AudioStops } from './AudioStops';
import { MapLoading } from './MapLoading';
import { UserPositionLayers } from './UserPositionLayers';

interface WalkMapProps {
  // The walk, drawn as lines: one for a drawn walk, several pieces for a shared trip (never joined).
  pieces: readonly (readonly Stop[])[];
  // Dots: the points the user puts down while drawing, or the places of a shared trip.
  stops?: readonly Stop[];
  // The clips of an audio walk, as numbered discs.
  clips?: readonly RoutedClip[];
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
  clips = [],
  onPress,
  start = null,
  position = null,
  follow = false,
}: WalkMapProps) {
  const camera = useRef<CameraRef>(null);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [initial] = useState(() => pathBounds([...pieces.flat(), ...stops]));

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
      const start = piece[0]!;
      const end = piece.at(-1)!;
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
              'circle-radius': 14,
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
              'circle-radius': 14,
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
        <AudioStops clips={clips} />
        {position && <UserPositionLayers position={position} />}
      </Map>
      {!loaded && <MapLoading failed={failed} />}
    </View>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
