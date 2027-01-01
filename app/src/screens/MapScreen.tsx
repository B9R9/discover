import {
  Camera,
  Map,
  GeoJSONSource,
  Layer,
  Images,
  type CameraRef,
  type MapRef,
} from '@maplibre/maplibre-react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as Location from 'expo-location';
import { SafeAreaView } from 'react-native-safe-area-context';

import { MapLoading } from '@/components/MapLoading';
import { CitySwitch } from '@/components/CitySwitch';
import { EventVenueCard } from '@/components/EventVenueCard';
import { EVENT_VENUE_LAYER, EventVenueLayers } from '@/components/EventVenueLayers';
import { PlaceEvents } from '@/components/PlaceEvents';
import type { City } from '@/features/city/cities';
import { useCity } from '@/features/city/useCity';
import { OSM_STYLE, POI_IMAGES } from '@/features/demo/demoMap';
import { eventVenues, placesWithEvents } from '@/features/events/cityEvents';
import { useCityEvents } from '@/features/events/useCityEvents';
import { DEFAULT_ZOOM } from '@/features/map/mapStyle';
import { loadWalksWithRoutes, getSharedWalks } from '@/features/demo/demoWalks';
import { GUIDE_CATEGORIES, GUIDES, useGuidePlaces } from '@/features/places/useGuidePlaces';
import { useGPSTracking } from '@/features/location/useGPSTracking';
import { useHeading } from '@/features/places/useHeading';
import { fetchFootRoute } from '@/features/walks/footRoute';
import { t } from '@/lib/i18n/t';
import { spacing, radius, fonts } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

// Mode démo : carte OSM avec POIs, balades, mode navigation GPS.
export function MapScreen() {
  const city = useCity();
  // A new city starts from a fresh map: camera, selection and route all belong to the previous one.
  return <CityMap key={city.id} city={city} />;
}

function CityMap({ city }: { city: City }) {
  const { colors } = useTheme();
  const db = useSQLiteContext();
  const guidePlaces = useGuidePlaces();
  const events = useCityEvents(city.id);
  const mapRef = useRef<MapRef>(null);

  // Toggles par catégorie
  const [activeCategories, setActiveCategories] = useState<string[]>(
    GUIDE_CATEGORIES.map((c) => c.key),
  );
  const [showWalks, setShowWalks] = useState(true);
  const [showEvents, setShowEvents] = useState(true);
  const [selectedVenueId, setSelectedVenueId] = useState<string | null>(null);
  const venues = useMemo(() => eventVenues(events ?? [], new Date()), [events]);
  const busyPlaces = useMemo(() => placesWithEvents(events ?? [], new Date()), [events]);
  const selectedVenue = venues.find((venue) => venue.id === selectedVenueId) ?? null;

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

  // Tracés à pied des balades
  const [walksRoutes, setWalksRoutes] = useState<
    { id: string; name: string; coordinates: [number, number][] }[]
  >([]);

  // Itinéraire calculé à la demande
  const [userRoute, setUserRoute] = useState<[number, number][] | null>(null);
  const [routeLoading, setRouteLoading] = useState(false);

  // Charge les tracés au montage
  useEffect(() => {
    loadWalksWithRoutes(db, city).then(setWalksRoutes).catch(console.warn);
  }, [db, city]);

  // Position : GPS réel en mode navigation, simulée sinon
  const position = navigationMode && gpsPosition
    ? { latitude: gpsPosition.latitude, longitude: gpsPosition.longitude }
    : { latitude: city.center[1], longitude: city.center[0] };
  const userPos: [number, number] = [position.longitude, position.latitude];

  const selected = guidePlaces.find((p) => p.id === selectedId) ?? null;
  const sharedWalks = useMemo(() => getSharedWalks(city), [city]);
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
    const found = GUIDES[city.id].find((g) => g.id === selected.id);
    if (!found) return null;
    return found.fr || found.en;
  }, [selected, city]);

  // Calcule l'itinéraire vers le POI
  const showRouteToPoi = async () => {
    if (!selected) return;
    setRouteLoading(true);
    const route = await fetchFootRoute([userPos, [selected.longitude, selected.latitude]]);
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
    const route = await fetchFootRoute([userPos, start]);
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
          hasEvents: showEvents && busyPlaces.includes(p.id),
        },
        geometry: {
          type: 'Point' as const,
          coordinates: [p.longitude, p.latitude],
        },
      })),
    };
  }, [guidePlaces, activeCategories, selectedId, showEvents, busyPlaces]);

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
      layers: ['poi-icons', 'poi-selected', 'poi-halo'],
    });
    if (poiFeatures && poiFeatures.length > 0) {
      const props = poiFeatures[0].properties as { id?: string } | undefined;
      if (props?.id) {
        setSelectedId(props.id);
        setSelectedWalkId(null);
        setSelectedVenueId(null);
        return;
      }
    }

    if (showEvents && venues.length > 0) {
      const [venue] = await mapRef.current.queryRenderedFeatures(point, {
        layers: [EVENT_VENUE_LAYER],
      });
      if (typeof venue?.properties?.id === 'string') {
        setSelectedVenueId(venue.properties.id);
        setSelectedId(null);
        setSelectedWalkId(null);
        return;
      }
    }

    if (showWalks) {
      const walkFeatures = await mapRef.current.queryRenderedFeatures(point, {
        layers: ['walks-line', 'walks-outline', 'walk-start', 'walk-end'],
      });
      if (walkFeatures && walkFeatures.length > 0) {
        const props = walkFeatures[0].properties as
          | { id?: string; walkId?: string; kind?: string }
          | undefined;
        const walkId = props?.walkId || (props?.kind === 'line' ? props?.id : undefined);
        if (walkId) {
          setSelectedWalkId(walkId);
          setSelectedId(null);
          setSelectedVenueId(null);
          return;
        }
      }
    }

    setSelectedId(null);
    setSelectedWalkId(null);
    setSelectedVenueId(null);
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
        <Camera ref={camera} initialViewState={{ center: city.center, zoom: DEFAULT_ZOOM }} />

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

        {showEvents && <EventVenueLayers venues={venues} selectedId={selectedVenueId} />}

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
          id="poi-events-badge"
          type="circle"
          source="pois"
          filter={['==', ['get', 'hasEvents'], true]}
          paint={{
            'circle-radius': 6,
            'circle-color': colors.lantern,
            'circle-stroke-width': 1.5,
            'circle-stroke-color': colors.ink,
            'circle-translate': [12, -12],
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

      <SafeAreaView edges={['top']} style={styles.cities} pointerEvents="box-none">
        <CitySwitch />
      </SafeAreaView>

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
        {venues.length > 0 && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('events.onMap')}
            accessibilityState={{ selected: showEvents }}
            onPress={() => {
              setShowEvents(!showEvents);
              setSelectedVenueId(null);
            }}
            style={[
              styles.roundToggle,
              {
                backgroundColor: showEvents ? colors.stamp : colors.paperLight,
                borderColor: colors.ink,
                opacity: showEvents ? 1 : 0.5,
              },
            ]}
          >
            <Text style={{ fontSize: 20 }}>🎭</Text>
          </Pressable>
        )}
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
          <ScrollView style={styles.events}>
            <PlaceEvents key={selected.id} placeId={selected.id} events={events} />
          </ScrollView>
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
                const found = GUIDES[city.id].find((g) => g.id === selected.id);
                if (found?.url) Linking.openURL(found.url);
              }}
              style={[styles.actionButton, { backgroundColor: colors.paperLight, borderColor: colors.ink, borderWidth: 1.5 }]}
            >
              <Text style={[styles.actionText, { color: colors.ink }]}>ℹ️ Infos</Text>
            </Pressable>
          </View>
        </View>
      )}

      {selectedVenue && (
        <EventVenueCard
          key={selectedVenue.id}
          venue={selectedVenue}
          onClose={() => setSelectedVenueId(null)}
        />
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
  cities: { position: 'absolute', top: spacing.sm, left: spacing.md },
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
    right: spacing.md,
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
  // The card never covers the whole map: a long programme scrolls inside it.
  events: {
    maxHeight: 240,
    flexGrow: 0,
    marginBottom: spacing.sm,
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
