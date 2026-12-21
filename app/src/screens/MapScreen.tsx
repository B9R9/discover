import {
  Camera,
  Map,
  GeoJSONSource,
  Layer,
  Images,
  type CameraRef,
  type MapRef,
} from '@maplibre/maplibre-react-native';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import * as Location from 'expo-location';

import { MapLoading } from '@/components/MapLoading';
import { DEFAULT_CENTER, DEFAULT_ZOOM } from '@/features/map/mapStyle';
import { loadWalksWithRoutes, getSharedWalks } from '@/features/demo/demoWalks';
import { GUIDE_CATEGORIES, useGuidePlaces } from '@/features/places/useGuidePlaces';
import { useGPSTracking } from '@/features/location/useGPSTracking';
import { useHeading } from '@/features/places/useHeading';
import guide from '@/features/places/guide.json';
import { spacing, radius, fonts } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

// Style OpenStreetMap via MapLibre (tuiles OSM publics).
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

// Images PNG des marqueurs POI (emoji Twemoji en couleur)
const POI_IMAGES = {
  'poi-café': require('@/assets/poi-markers/poi-café.png'),
  'poi-restaurant': require('@/assets/poi-markers/poi-restaurant.png'),
  'poi-musée': require('@/assets/poi-markers/poi-musée.png'),
  'poi-sauna': require('@/assets/poi-markers/poi-sauna.png'),
  'poi-marché': require('@/assets/poi-markers/poi-marché.png'),
  'poi-parc': require('@/assets/poi-markers/poi-parc.png'),
  'poi-default': require('@/assets/poi-markers/poi-default.png'),
};

// Calcule un itinéraire piéton via OSRM entre deux points.
async function fetchRoute(start: [number, number], end: [number, number]): Promise<[number, number][] | null> {
  const url = `https://router.project-osrm.org/route/v1/foot/${start[0]},${start[1]};${end[0]},${end[1]}?geometries=geojson&overview=full&steps=true`;
  try {
    const res = await fetch(url);
    const data = await res.json();
    if (data.code === 'Ok' && data.routes?.[0]?.geometry?.coordinates) {
      return data.routes[0].geometry.coordinates as [number, number][];
    }
  } catch (e) {
    console.warn('OSRM route failed', e);
  }
  return null;
}

// Mode démo : carte OSM avec POIs, balades, mode navigation GPS.
export function MapScreen() {
  const { colors } = useTheme();
  const guidePlaces = useGuidePlaces();
  const mapRef = useRef<MapRef>(null);

  // Toggles par catégorie
  const [activeCategories, setActiveCategories] = useState<string[]>(
    GUIDE_CATEGORIES.map((c) => c.key),
  );
  const [showWalks, setShowWalks] = useState(true);

  const toggleCategory = (key: string) => {
    setActiveCategories((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key],
    );
  };

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedWalkId, setSelectedWalkId] = useState<string | null>(null);
  const [mapLoaded, setMapLoaded] = useState(false);
  const [mapFailed, setMapFailed] = useState(false);
  const camera = useRef<CameraRef>(null);

  // Mode navigation GPS
  const [navigationMode, setNavigationMode] = useState(false);
  const { position: gpsPosition, permissionGranted, requestPermission } = useGPSTracking(navigationMode);
  const heading = useHeading(navigationMode);

  // Routes OSRM chargées (géométries suivant les rues piétonnes)
  const [walksRoutes, setWalksRoutes] = useState<
    { id: string; name: string; coordinates: [number, number][] }[]
  >([]);

  // Itinéraire calculé à la demande
  const [userRoute, setUserRoute] = useState<[number, number][] | null>(null);
  const [routeLoading, setRouteLoading] = useState(false);

  // Charge les routes OSRM au montage
  useEffect(() => {
    loadWalksWithRoutes().then(setWalksRoutes).catch(console.warn);
  }, []);

  // Position : GPS réel en mode navigation, simulée sinon
  const position = navigationMode && gpsPosition
    ? { latitude: gpsPosition.latitude, longitude: gpsPosition.longitude }
    : { latitude: 60.1699, longitude: 24.9384 };
  const userPos: [number, number] = [position.longitude, position.latitude];

  const selected = guidePlaces.find((p) => p.id === selectedId) ?? null;
  const sharedWalks = useMemo(() => getSharedWalks(), []);
  const selectedWalk = sharedWalks.find((w) => w.id === selectedWalkId) ?? null;

  // Active le mode navigation GPS (demande la permission)
  const toggleNavigation = async () => {
    if (!navigationMode) {
      const granted = await Location.requestForegroundPermissionsAsync();
      if (!granted.granted) return;
      setNavigationMode(true);
    } else {
      setNavigationMode(false);
    }
  };

  // Centre la carte sur la position actuelle
  const centerOnUser = () => {
    camera.current?.flyTo({ center: [position.longitude, position.latitude], zoom: 16, duration: 500 });
  };

  const zoomIn = () => camera.current?.zoomTo(17, 300);
  const zoomOut = () => camera.current?.zoomTo(11, 300);

  // Icône emoji par catégorie
  const categoryIcon = (cat: string | null): string => {
    const found = GUIDE_CATEGORIES.find((c) => c.key === cat);
    return found?.icon || '📍';
  };

  // Description courte du POI
  const selectedDescription = useMemo(() => {
    if (!selected) return null;
    const raw = guide as unknown as Array<{ id: string; fr: string; en: string }>;
    const found = raw.find((g) => g.id === selected.id);
    if (!found) return null;
    return found.fr || found.en;
  }, [selected]);

  // Calcule l'itinéraire vers le POI
  const showRouteToPoi = async () => {
    if (!selected) return;
    setRouteLoading(true);
    const route = await fetchRoute(userPos, [selected.longitude, selected.latitude]);
    setRouteLoading(false);
    if (route) {
      setUserRoute(route);
      const lats = route.map((c) => c[1]);
      const lons = route.map((c) => c[0]);
      const midLat = (Math.min(...lats) + Math.max(...lats)) / 2;
      const midLon = (Math.min(...lons) + Math.max(...lons)) / 2;
      camera.current?.flyTo({ center: [midLon, midLat], zoom: 14, duration: 500 });
    }
  };

  // Calcule l'itinéraire vers la balade
  const showRouteToWalk = async () => {
    if (!selectedWalk || selectedWalk.path.length < 2) return;
    setRouteLoading(true);
    const start = selectedWalk.path[0];
    const route = await fetchRoute(userPos, start);
    setRouteLoading(false);
    if (route) {
      setUserRoute(route);
      camera.current?.flyTo({ center: start, zoom: 14, duration: 500 });
    }
  };

  // GeoJSON des POIs
  const placesGeoJSON = useMemo(() => {
    const filtered = guidePlaces.filter((p) =>
      activeCategories.includes(p.category || 'autre'),
    );
    return {
      type: 'FeatureCollection' as const,
      features: filtered.map((p) => ({
        type: 'Feature' as const,
        properties: {
          id: p.id,
          name: p.name,
          category: p.category,
          icon: `poi-${p.category || 'default'}`,
          selected: p.id === selectedId,
        },
        geometry: {
          type: 'Point' as const,
          coordinates: [p.longitude, p.latitude],
        },
      })),
    };
  }, [guidePlaces, activeCategories, selectedId]);

  // GeoJSON des balades
  const walksGeoJSON = useMemo(() => {
    if (!showWalks || walksRoutes.length === 0) {
      return { type: 'FeatureCollection' as const, features: [] };
    }
    const lineFeatures = walksRoutes.map((route) => ({
      type: 'Feature' as const,
      properties: {
        id: route.id,
        name: route.name,
        selected: route.id === selectedWalkId,
        kind: 'line',
      },
      geometry: { type: 'LineString' as const, coordinates: route.coordinates },
    }));
    const endpointFeatures = walksRoutes.flatMap((route) => {
      if (route.coordinates.length < 2) return [];
      const start = route.coordinates[0];
      const end = route.coordinates[route.coordinates.length - 1];
      return [
        {
          type: 'Feature' as const,
          properties: { id: `${route.id}-start`, kind: 'start', walkId: route.id },
          geometry: { type: 'Point' as const, coordinates: start },
        },
        {
          type: 'Feature' as const,
          properties: { id: `${route.id}-end`, kind: 'end', walkId: route.id },
          geometry: { type: 'Point' as const, coordinates: end },
        },
      ];
    });
    return {
      type: 'FeatureCollection' as const,
      features: [...lineFeatures, ...endpointFeatures],
    };
  }, [showWalks, walksRoutes, selectedWalkId]);

  // GeoJSON de l'itinéraire utilisateur
  const userRouteGeoJSON = useMemo(() => {
    if (!userRoute) return null;
    return {
      type: 'FeatureCollection' as const,
      features: [
        {
          type: 'Feature' as const,
          properties: { kind: 'user-route' },
          geometry: { type: 'LineString' as const, coordinates: userRoute },
        },
        {
          type: 'Feature' as const,
          properties: { kind: 'user-route-start' },
          geometry: { type: 'Point' as const, coordinates: userRoute[0] },
        },
        {
          type: 'Feature' as const,
          properties: { kind: 'user-route-end' },
          geometry: {
            type: 'Point' as const,
            coordinates: userRoute[userRoute.length - 1],
          },
        },
      ],
    };
  }, [userRoute]);

  // GeoJSON de la position utilisateur (point bleu)
  const userPositionGeoJSON = useMemo(() => {
    return {
      type: 'FeatureCollection' as const,
      features: [
        {
          type: 'Feature' as const,
          properties: { kind: 'user-position' },
          geometry: { type: 'Point' as const, coordinates: [position.longitude, position.latitude] },
        },
      ],
    };
  }, [position]);

  // Gère le clic sur la carte
  const handleMapPress = async (e: any) => {
    const point = e.nativeEvent.point as [number, number];
    if (!point || !mapRef.current) return;

    const poiFeatures = await mapRef.current.queryRenderedFeatures(point, {
      layerIds: ['poi-icons', 'poi-selected', 'poi-halo'],
    });
    if (poiFeatures && poiFeatures.length > 0) {
      const props = poiFeatures[0].properties as { id?: string } | undefined;
      if (props?.id) {
        setSelectedId(props.id);
        setSelectedWalkId(null);
        return;
      }
    }

    if (showWalks) {
      const walkFeatures = await mapRef.current.queryRenderedFeatures(point, {
        layerIds: ['walks-line', 'walks-outline', 'walk-start', 'walk-end'],
      });
      if (walkFeatures && walkFeatures.length > 0) {
        const props = walkFeatures[0].properties as
          | { id?: string; walkId?: string; kind?: string }
          | undefined;
        const walkId = props?.walkId || (props?.kind === 'line' ? props?.id : undefined);
        if (walkId) {
          setSelectedWalkId(walkId);
          setSelectedId(null);
          return;
        }
      }
    }

    setSelectedId(null);
    setSelectedWalkId(null);
    setUserRoute(null);
  };

  return (
    <View style={styles.screen}>
      <Map
        ref={mapRef}
        style={styles.screen}
        mapStyle={OSM_STYLE}
        logo={false}
        compass={false}
        attributionPosition={{ bottom: spacing.sm, right: spacing.sm }}
        onDidFinishLoadingMap={() => setMapLoaded(true)}
        onDidFailLoadingMap={() => setMapFailed(true)}
        onPress={handleMapPress}
      >
        <Camera ref={camera} initialViewState={{ center: DEFAULT_CENTER, zoom: DEFAULT_ZOOM }} />

        <Images images={POI_IMAGES} />

        {/* Position utilisateur (point bleu avec halo) */}
        <GeoJSONSource id="user-position" data={userPositionGeoJSON} />
        <Layer
          id="user-position-halo"
          type="circle"
          source="user-position"
          paint={{
            'circle-radius': 20,
            'circle-color': 'rgba(30,136,229,0.2)',
          }}
        />
        <Layer
          id="user-position-dot"
          type="circle"
          source="user-position"
          paint={{
            'circle-radius': 8,
            'circle-color': '#1E88E5',
            'circle-stroke-width': 3,
            'circle-stroke-color': '#FFFFFF',
          }}
        />

        {/* Itinéraire utilisateur calculé (bleu) */}
        {userRouteGeoJSON && (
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
        )}

        {/* Tracés des balades */}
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
            'line-color': [
              'case',
              ['==', ['get', 'selected'], true],
              colors.stamp,
              '#E8590C',
            ],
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

        {/* POIs */}
        <GeoJSONSource id="pois" data={placesGeoJSON} />
        <Layer
          id="poi-halo"
          type="circle"
          source="pois"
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
          source="pois"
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
          source="pois"
          filter={['==', ['get', 'selected'], true]}
          paint={{
            'circle-radius': 24,
            'circle-color': 'rgba(0,0,0,0)',
            'circle-stroke-width': 3,
            'circle-stroke-color': colors.stamp,
          }}
        />
      </Map>

      {/* Boussole / indication nord en mode navigation */}
      {navigationMode && heading !== null && (
        <View style={[styles.compass, { backgroundColor: colors.paperLight, borderColor: colors.ink }]}>
          <Text style={{ fontSize: 20 }}>🧭</Text>
          <Text style={[styles.compassText, { color: colors.ink }]}>
            {Math.round(heading)}°
          </Text>
        </View>
      )}

      {/* Toggles ronds de catégories sur le côté gauche */}
      <View style={styles.categoryColumn}>
        {GUIDE_CATEGORIES.map((cat) => {
          const active = activeCategories.includes(cat.key);
          return (
            <Pressable
              key={cat.key}
              onPress={() => toggleCategory(cat.key)}
              style={[
                styles.roundToggle,
                {
                  backgroundColor: active ? colors.stamp : colors.paperLight,
                  borderColor: colors.ink,
                  opacity: active ? 1 : 0.5,
                },
              ]}
            >
              <Text style={{ fontSize: 20 }}>{cat.icon}</Text>
            </Pressable>
          );
        })}
        <Pressable
          onPress={() => setShowWalks(!showWalks)}
          style={[
            styles.roundToggle,
            {
              backgroundColor: showWalks ? colors.stamp : colors.paperLight,
              borderColor: colors.ink,
              opacity: showWalks ? 1 : 0.5,
            },
          ]}
        >
          <Text style={{ fontSize: 20 }}>🛤️</Text>
        </Pressable>
      </View>

      {/* Boutons ronds flottants à droite */}
      <View style={styles.fabColumn}>
        {/* Bouton mode navigation GPS */}
        <Pressable
          onPress={toggleNavigation}
          style={[
            styles.fab,
            {
              backgroundColor: navigationMode ? '#1E88E5' : colors.paperLight,
              borderColor: colors.ink,
            },
          ]}
        >
          <Text style={{ fontSize: 20 }}>{navigationMode ? '📡' : '📍'}</Text>
        </Pressable>
        <Pressable
          onPress={centerOnUser}
          style={[styles.fab, { backgroundColor: colors.paperLight, borderColor: colors.ink }]}
        >
          <Text style={{ fontSize: 20 }}>🎯</Text>
        </Pressable>
        <Pressable
          onPress={zoomIn}
          style={[styles.fab, { backgroundColor: colors.paperLight, borderColor: colors.ink }]}
        >
          <Text style={[styles.fabText, { color: colors.ink }]}>+</Text>
        </Pressable>
        <Pressable
          onPress={zoomOut}
          style={[styles.fab, { backgroundColor: colors.paperLight, borderColor: colors.ink }]}
        >
          <Text style={[styles.fabText, { color: colors.ink }]}>−</Text>
        </Pressable>
      </View>

      {/* Fenêtre d'info POI sélectionné */}
      {selected && (
        <View style={[styles.placeCard, { backgroundColor: colors.paperLight, borderColor: colors.ink }]}>
          <Pressable onPress={() => setSelectedId(null)} style={styles.closeButton}>
            <Text style={{ color: colors.ink, fontSize: 20 }}>✕</Text>
          </Pressable>
          <View style={styles.placeHeader}>
            <Text style={{ fontSize: 28 }}>{categoryIcon(selected.category)}</Text>
            <View style={{ flex: 1 }}>
              <Text style={[styles.placeName, { color: colors.ink }]}>{selected.name}</Text>
              <Text style={[styles.placeCategory, { color: colors.muted }]}>{selected.category}</Text>
            </View>
          </View>
          {selectedDescription && (
            <Text style={[styles.description, { color: colors.ink }]}>{selectedDescription}</Text>
          )}
          <View style={styles.actionRow}>
            <Pressable
              onPress={showRouteToPoi}
              disabled={routeLoading}
              style={[styles.actionButton, { backgroundColor: colors.stamp }]}
            >
              <Text style={[styles.actionText, { color: colors.paperLight }]}>
                {routeLoading ? '…' : '🧭 Itinéraire'}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => {
                setShowWalks(true);
                camera.current?.flyTo({
                  center: [selected.longitude, selected.latitude],
                  zoom: 14,
                  duration: 500,
                });
              }}
              style={[styles.actionButton, { backgroundColor: colors.paperLight, borderColor: colors.ink, borderWidth: 1.5 }]}
            >
              <Text style={[styles.actionText, { color: colors.ink }]}>🛤️ Balades</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                const raw = guide as unknown as Array<{ id: string; url: string }>;
                const found = raw.find((g) => g.id === selected.id);
                if (found?.url) Linking.openURL(found.url);
              }}
              style={[styles.actionButton, { backgroundColor: colors.paperLight, borderColor: colors.ink, borderWidth: 1.5 }]}
            >
              <Text style={[styles.actionText, { color: colors.ink }]}>ℹ️ Infos</Text>
            </Pressable>
          </View>
        </View>
      )}

      {/* Fenêtre d'info balade sélectionnée */}
      {selectedWalk && (
        <View style={[styles.placeCard, { backgroundColor: colors.paperLight, borderColor: colors.ink }]}>
          <Pressable onPress={() => setSelectedWalkId(null)} style={styles.closeButton}>
            <Text style={{ color: colors.ink, fontSize: 20 }}>✕</Text>
          </Pressable>
          <View style={styles.placeHeader}>
            <Text style={{ fontSize: 28 }}>🛤️</Text>
            <View style={{ flex: 1 }}>
              <Text style={[styles.placeName, { color: colors.ink }]}>{selectedWalk.name}</Text>
              <Text style={[styles.placeCategory, { color: colors.muted }]}>
                {Math.round(selectedWalk.distanceMeters)} m · ~{Math.round(selectedWalk.durationSeconds / 60)} min
              </Text>
            </View>
          </View>
          <View style={styles.actionRow}>
            <Pressable
              onPress={showRouteToWalk}
              disabled={routeLoading}
              style={[styles.actionButton, { backgroundColor: colors.stamp }]}
            >
              <Text style={[styles.actionText, { color: colors.paperLight }]}>
                {routeLoading ? '…' : '🧭 Vers le départ'}
              </Text>
            </Pressable>
          </View>
        </View>
      )}

      {!mapLoaded && <MapLoading failed={mapFailed} />}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  categoryColumn: {
    position: 'absolute',
    left: spacing.md,
    top: '20%',
    gap: spacing.sm,
  },
  roundToggle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 3,
    elevation: 3,
  },
  compass: {
    position: 'absolute',
    top: spacing.lg,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.md,
    borderWidth: 1.5,
  },
  compassText: {
    fontFamily: fonts.bodyBold,
    fontSize: 14,
  },
  fabColumn: {
    position: 'absolute',
    right: spacing.md,
    top: '30%',
    gap: spacing.md,
  },
  fab: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  fabText: {
    fontSize: 24,
    fontFamily: fonts.bodyBold,
  },
  placeCard: {
    position: 'absolute',
    bottom: spacing.lg,
    left: spacing.md,
    right: spacing.md,
    borderWidth: 2,
    borderRadius: radius.card,
    padding: spacing.md,
  },
  placeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.md,
    paddingRight: spacing.xl,
  },
  placeName: {
    fontFamily: fonts.title,
    fontSize: 20,
  },
  placeCategory: {
    fontFamily: fonts.body,
    fontSize: 14,
  },
  description: {
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 20,
    marginBottom: spacing.md,
  },
  closeButton: {
    position: 'absolute',
    top: spacing.sm,
    right: spacing.sm,
    padding: spacing.xs,
  },
  actionRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  actionButton: {
    flex: 1,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    alignItems: 'center',
  },
  actionText: {
    fontFamily: fonts.bodyBold,
    fontSize: 14,
  },
});
