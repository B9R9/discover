import {
  Camera,
  Map,
  GeoJSONSource,
  Layer,
  Images,
  type CameraRef,
  type MapRef,
  type PressEvent,
} from '@maplibre/maplibre-react-native';
import type { SharedWalk } from '@discover/shared';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type NativeSyntheticEvent,
} from 'react-native';
import * as Location from 'expo-location';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ActiveWalkCard } from '@/components/ActiveWalkCard';
import { AudioStops } from '@/components/AudioStops';
import { MapLoading } from '@/components/MapLoading';
import { CitySwitch } from '@/components/CitySwitch';
import { EventVenueCard } from '@/components/EventVenueCard';
import { EventVenueLayers, PlaceEventBadges } from '@/components/EventVenueLayers';
import { PlaceBubble, WalkBubble } from '@/components/MapBubbles';
import { MapToggles } from '@/components/MapToggles';
import { PlaceEvents } from '@/components/PlaceEvents';
import { UserPositionLayers } from '@/components/UserPositionLayers';
import { UserRouteLayers } from '@/components/UserRouteLayers';
import { WalkLayers } from '@/components/WalkLayers';
import { WalkViewerModal } from '@/components/WalkViewerModal';
import { useWalkClips } from '@/features/audioWalk/useWalkClips';
import type { City } from '@/features/city/cities';
import { useCity } from '@/features/city/useCity';
import { OSM_STYLE, POI_IMAGES } from '@/features/demo/demoMap';
import { eventVenues, placesWithEvents } from '@/features/events/cityEvents';
import { useCityEvents } from '@/features/events/useCityEvents';
import { readMapPress } from '@/features/map/mapPress';
import { DEFAULT_ZOOM } from '@/features/map/mapStyle';
import { getSharedWalks, loadSharedWalks } from '@/features/demo/demoWalks';
import { GUIDE_CATEGORIES, useGuidePlaces } from '@/features/places/useGuidePlaces';
import { useGPSTracking } from '@/features/location/useGPSTracking';
import { useHeading } from '@/features/places/useHeading';
import { fetchFootRoute } from '@/features/walks/footRoute';
import { placesAlongWalk } from '@/features/walks/placesAlongWalk';
import { pathBounds } from '@/features/walks/pathBounds';
import { walkStartingAt } from '@/features/walks/walkStartingAt';
import { spacing, radius, fonts } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

// Marges autour d'une balade : les boutons sur les côtés, la fiche de la balade en bas.
const WALK_PADDING = { top: 90, right: 72, bottom: 190, left: 72 };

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
  const mapRef = useRef<MapRef>(null);
  const events = useCityEvents(city.id);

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
  const [showEvents, setShowEvents] = useState(true);
  const [selectedVenueId, setSelectedVenueId] = useState<string | null>(null);
  const [mapLoaded, setMapLoaded] = useState(false);
  const [mapFailed, setMapFailed] = useState(false);
  const camera = useRef<CameraRef>(null);

  // Mode navigation GPS
  const [navigationMode, setNavigationMode] = useState(false);
  const { position: gpsPosition } = useGPSTracking(navigationMode);
  const heading = useHeading(navigationMode);

  // Balades avec leur tracé à pied, null tant qu'il n'est pas calculé
  const [routedWalks, setRoutedWalks] = useState<SharedWalk[] | null>(null);

  // Balade en cours : la carte ne montre plus qu'elle et les lieux autour
  const [activeWalkId, setActiveWalkId] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const [cardHeight, setCardHeight] = useState(0);

  // Itinéraire calculé à la demande
  const [userRoute, setUserRoute] = useState<[number, number][] | null>(null);
  const [routeLoading, setRouteLoading] = useState(false);

  // Charge les tracés au montage
  useEffect(() => {
    loadSharedWalks(db, city).then(setRoutedWalks).catch(console.warn);
  }, [db, city]);

  // Position : GPS réel en mode navigation, simulée sinon
  const position =
    navigationMode && gpsPosition
      ? { latitude: gpsPosition.latitude, longitude: gpsPosition.longitude }
      : { latitude: city.center[1], longitude: city.center[0] };
  const userPos: [number, number] = [position.longitude, position.latitude];

  const selected = guidePlaces.find((p) => p.id === selectedId) ?? null;
  const sharedWalks = useMemo(() => routedWalks ?? getSharedWalks(city), [routedWalks, city]);
  const selectedWalk = sharedWalks.find((w) => w.id === selectedWalkId) ?? null;

  const activeWalk = sharedWalks.find((w) => w.id === activeWalkId) ?? null;
  const activeClips = useWalkClips(activeWalk);
  // Pendant une balade, les salles sont filtrées comme les lieux : à 200 m du tracé au plus.
  const venues = useMemo(() => {
    const all = eventVenues(events ?? [], new Date());
    return activeWalk ? placesAlongWalk(all, activeWalk) : all;
  }, [events, activeWalk]);
  const busyPlaces = useMemo(() => placesWithEvents(events ?? [], new Date()), [events]);
  const selectedVenue = venues.find((venue) => venue.id === selectedVenueId) ?? null;
  const drawnWalks = useMemo(() => {
    if (activeWalk) return [activeWalk];
    return showWalks ? (routedWalks ?? []) : [];
  }, [activeWalk, showWalks, routedWalks]);

  // Active le mode navigation GPS (demande la permission)
  const startNavigation = async () => {
    const granted = await Location.requestForegroundPermissionsAsync();
    if (granted.granted) setNavigationMode(true);
  };
  const toggleNavigation = () => {
    if (navigationMode) setNavigationMode(false);
    else startNavigation().catch(console.warn);
  };

  const startWalk = (walk: SharedWalk) => {
    setActiveWalkId(walk.id);
    setSelectedWalkId(null);
    setUserRoute(null);
    const bounds = pathBounds(walk.path);
    if (bounds) camera.current?.fitBounds(bounds, { padding: WALK_PADDING, duration: 600 });
    // Sans GPS, le point bleu est au centre de la ville : trompeur pendant une balade.
    startNavigation().catch(console.warn);
  };

  const stopWalk = () => {
    setActiveWalkId(null);
    setUserRoute(null);
  };

  // Centre la carte sur la position actuelle
  const centerOnUser = () => {
    camera.current?.flyTo({
      center: [position.longitude, position.latitude],
      zoom: 16,
      duration: 500,
    });
  };

  const zoomIn = () => camera.current?.zoomTo(17, { duration: 300 });
  const zoomOut = () => camera.current?.zoomTo(11, { duration: 300 });

  // Icône emoji par catégorie
  const categoryIcon = (cat: string | null): string => {
    const found = GUIDE_CATEGORIES.find((c) => c.key === cat);
    return found?.icon || '📍';
  };

  // Un départ de balade peut être caché sous le repère d'un lieu : la bulle du lieu y mène.
  const walkFromHere = selected ? walkStartingAt(sharedWalks, selected) : null;
  const showWalksFromPoi = () => {
    if (!selected) return;
    setShowWalks(true);
    if (walkFromHere) {
      setSelectedId(null);
      setSelectedWalkId(walkFromHere.id);
    }
    camera.current?.flyTo({
      center: [selected.longitude, selected.latitude],
      zoom: 14,
      duration: 500,
    });
  };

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
    const start = selectedWalk?.path[0];
    if (!start) return;
    setRouteLoading(true);
    const route = await fetchFootRoute([userPos, start]);
    setRouteLoading(false);
    if (route) {
      setUserRoute(route);
      camera.current?.flyTo({ center: start, zoom: 14, duration: 500 });
    }
  };

  // Lieux affichés : les catégories cochées et, pendant une balade, seulement autour du chemin
  const shownPlaces = useMemo(() => {
    const chosen = guidePlaces.filter((p) => activeCategories.includes(p.category || 'autre'));
    return activeWalk ? placesAlongWalk(chosen, activeWalk) : chosen;
  }, [guidePlaces, activeCategories, activeWalk]);

  // GeoJSON des POIs
  const placesGeoJSON = useMemo(() => {
    return {
      type: 'FeatureCollection' as const,
      features: shownPlaces.map((p) => ({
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
  }, [shownPlaces, selectedId, showEvents, busyPlaces]);

  // Gère le clic sur la carte
  const handleMapPress = async (e: NativeSyntheticEvent<PressEvent>) => {
    if (!mapRef.current) return;
    const press = await readMapPress(mapRef.current, e.nativeEvent.point, {
      venues: showEvents && venues.length > 0,
    });
    setSelectedId(press?.kind === 'place' ? press.placeId : null);
    setSelectedWalkId(press?.kind === 'walk' ? press.walkId : null);
    setSelectedVenueId(press?.kind === 'venue' ? press.venueId : null);
    if (!press) setUserRoute(null);
  };

  return (
    <View style={styles.screen}>
      <Map
        ref={mapRef}
        style={styles.screen}
        mapStyle={OSM_STYLE}
        logo={false}
        compass={false}
        attributionPosition={{
          bottom: activeWalk ? cardHeight + spacing.lg + spacing.sm : spacing.sm,
          right: spacing.sm,
        }}
        onDidFinishLoadingMap={() => setMapLoaded(true)}
        onDidFailLoadingMap={() => setMapFailed(true)}
        onPress={handleMapPress}
      >
        <Camera ref={camera} initialViewState={{ center: city.center, zoom: DEFAULT_ZOOM }} />

        <Images images={POI_IMAGES} />

        <UserPositionLayers position={userPos} />
        {userRoute && <UserRouteLayers route={userRoute} />}
        <WalkLayers walks={drawnWalks} selectedId={activeWalkId ?? selectedWalkId} />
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
        <PlaceEventBadges />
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
        <AudioStops clips={activeClips} onPress={() => setListening(true)} />
      </Map>

      <SafeAreaView edges={['top']} style={styles.cities} pointerEvents="box-none">
        <CitySwitch />
      </SafeAreaView>

      {/* Boussole / indication nord en mode navigation */}
      {navigationMode && heading !== null && (
        <View
          style={[styles.compass, { backgroundColor: colors.paperLight, borderColor: colors.ink }]}
        >
          <Text style={{ fontSize: 20 }}>🧭</Text>
          <Text style={[styles.compassText, { color: colors.ink }]}>{Math.round(heading)}°</Text>
        </View>
      )}

      <MapToggles
        activeCategories={activeCategories}
        onCategory={toggleCategory}
        showWalks={activeWalk ? null : showWalks}
        onWalks={() => setShowWalks(!showWalks)}
        showEvents={venues.length > 0 ? showEvents : null}
        onEvents={() => {
          setShowEvents(!showEvents);
          setSelectedVenueId(null);
        }}
      />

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

      {selected && (
        <PlaceBubble
          place={selected}
          icon={categoryIcon(selected.category)}
          routeLoading={routeLoading}
          walkFromHere={walkFromHere !== null}
          onRoute={showRouteToPoi}
          onWalks={activeWalk ? null : showWalksFromPoi}
          onClose={() => setSelectedId(null)}
          details={
            <ScrollView style={styles.events}>
              <PlaceEvents key={selected.id} placeId={selected.id} events={events} />
            </ScrollView>
          }
        />
      )}

      {selectedVenue && (
        <EventVenueCard
          key={selectedVenue.id}
          venue={selectedVenue}
          onClose={() => setSelectedVenueId(null)}
        />
      )}

      {selectedWalk && (
        <WalkBubble
          walk={selectedWalk}
          routeLoading={routeLoading}
          onStart={activeWalk ? null : () => startWalk(selectedWalk)}
          onRoute={showRouteToWalk}
          onClose={() => setSelectedWalkId(null)}
        />
      )}

      {activeWalk && !selected && !selectedWalk && !selectedVenue && (
        <ActiveWalkCard
          walk={activeWalk}
          places={shownPlaces.length}
          onListen={activeClips.length > 0 ? () => setListening(true) : null}
          onStop={stopWalk}
          onHeight={setCardHeight}
        />
      )}
      <WalkViewerModal walk={listening ? activeWalk : null} onClose={() => setListening(false)} />

      {!mapLoaded && <MapLoading failed={mapFailed} />}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  cities: { position: 'absolute', top: spacing.sm, left: spacing.md },
  // The card never covers the whole map: a long programme scrolls inside it.
  events: { maxHeight: 240, flexGrow: 0 },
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
});
