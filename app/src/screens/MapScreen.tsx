import { Camera, Map, type CameraRef } from '@maplibre/maplibre-react-native';
import type { PlaceId } from '@discover/shared';
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { MapLoading } from '@/components/MapLoading';
import { FogLayers } from '@/components/FogLayers';
import { PlaceLayers } from '@/components/PlaceLayers';
import { PlacesPanel } from '@/components/PlacesPanel';
import { RECENTER_SIZE, RecenterButton } from '@/components/RecenterButton';
import { FiltersSheet } from '@/components/FiltersSheet';
import { MapTopBar } from '@/components/MapTopBar';
import { TripAutoStopSheet } from '@/components/TripAutoStopSheet';
import { TripStopSheet } from '@/components/TripStopSheet';
import { UserDot } from '@/components/UserDot';
import { useMapFilter } from '@/features/filters/useMapFilter';
import { useFog } from '@/features/fog/useFog';
import { useLocationTracking } from '@/features/location/useLocationTracking';
import { DEFAULT_CENTER, DEFAULT_ZOOM } from '@/features/map/mapStyle';
import { useMapStyle } from '@/features/map/useMapStyle';
import { useHeading } from '@/features/places/useHeading';
import { onlyRecommended } from '@/features/places/nearbyPlaces';
import { useNearbyPlaces } from '@/features/places/useNearbyPlaces';
import { useWalkingRoute } from '@/features/places/useWalkingRoute';
import { useTripStop } from '@/features/trips/useTripStop';
import { useTrips } from '@/features/trips/useTrips';
import { spacing } from '@/theme/tokens';

export function MapScreen() {
  const db = useSQLiteContext();
  const [fog, refreshFog] = useFog(db);
  const [look, reloadMapStyle] = useMapStyle(db);
  const [trips, reloadTrips] = useTrips(db);
  const mapFilter = useMapFilter(db, refreshFog);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [stoppingTrip, openTripStop, closeTripStop] = useTripStop(db);
  const location = useLocationTracking(db);
  const position = location?.coords ?? null;
  const { places: allPlaces, lockedArea } = useNearbyPlaces(db, position);
  const [recommendedOnly, setRecommendedOnly] = useState(false);
  const places = useMemo(
    () => (recommendedOnly ? onlyRecommended(allPlaces) : allPlaces),
    [allPlaces, recommendedOnly],
  );
  const [selectedId, setSelectedId] = useState<PlaceId | null>(null);
  const [panelHeight, setPanelHeight] = useState(0);
  const [screenHeight, setScreenHeight] = useState(0);
  const [topBarBottom, setTopBarBottom] = useState(0);
  const [mapLoaded, setMapLoaded] = useState(false);
  const [mapFailed, setMapFailed] = useState(false);
  const { visibleIds } = mapFilter;
  // A filter hides discovered places outside it; undiscovered ones never had a marker.
  const shownPlaces = visibleIds
    ? places.filter((place) => !place.discovered || visibleIds.has(place.id))
    : places;
  const selected = places.find((place) => place.id === selectedId) ?? null;
  const heading = useHeading(selected !== null && !selected.discovered);
  const route = useWalkingRoute(db, selected, position);
  const camera = useRef<CameraRef>(null);
  const hasFix = position !== null;
  const newest = fog.fresh.at(-1);

  // Back from the camera: show the new discovery now, not at the next timer tick.
  useFocusEffect(refreshFog);
  // The map type is changed in the Profile: read it again when coming back.
  useFocusEffect(reloadMapStyle);

  useEffect(() => {
    if (newest) camera.current?.jumpTo({ center: [newest.longitude, newest.latitude] });
  }, [newest]);

  useEffect(() => {
    if (!position) return;
    camera.current?.jumpTo({ center: [position.longitude, position.latitude] });
    // Center once on the first fix, then let the user move the map freely.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasFix]);

  return (
    <View
      style={styles.screen}
      onLayout={(event) => setScreenHeight(event.nativeEvent.layout.height)}
    >
      <Map
        style={styles.screen}
        mapStyle={look.mapStyle}
        logo={false}
        compass={false}
        // Android puts the attribution bottom left, where the panel would hide it.
        attributionPosition={{ bottom: panelHeight + spacing.sm, left: spacing.sm }}
        onDidFinishLoadingMap={() => setMapLoaded(true)}
        onDidFailLoadingMap={() => setMapFailed(true)}
        // The panel covers the bottom of the map: center the camera on the visible part.
        contentInset={{ bottom: panelHeight }}
      >
        <Camera ref={camera} initialViewState={{ center: DEFAULT_CENTER, zoom: DEFAULT_ZOOM }} />
        {/* Fog désactivé pour le mode démo */}
        {/* <FogLayers {...fog} colors={look.colors} hatch={look.hatch} /> */}
        <PlaceLayers
          places={shownPlaces}
          route={route}
          selectedId={selectedId}
          colors={look.colors}
          onSelect={setSelectedId}
          onOpenPile={(center, zoom) => camera.current?.easeTo({ center, zoom, duration: 400 })}
        />
        {position && <UserDot {...position} colors={look.colors} />}
      </Map>
      {/* PlacesPanel désactivé pour le mode démo */}
      {/* <PlacesPanel
        places={places}
        hasPosition={hasFix}
        recommendedOnly={recommendedOnly}
        onToggleRecommended={() => setRecommendedOnly((on) => !on)}
        lockedAreaName={lockedArea?.name ?? null}
        selected={selected}
        onSelect={(id) => setSelectedId((current) => (current === id ? null : id))}
        heading={heading}
        route={route}
        onHeightChange={setPanelHeight}
        maxHeight={panelMaxHeight(screenHeight, topBarBottom)}
      /> */}
      <MapTopBar
        activeTrip={trips.active?.trip ?? null}
        reminderDays={trips.reminderDays}
        onStopTrip={openTripStop}
        filter={mapFilter.filter}
        trips={mapFilter.trips}
        shown={visibleIds?.size ?? mapFilter.discoveries.length}
        total={mapFilter.discoveries.length}
        onOpenFilters={() => setFiltersOpen(true)}
        onChangeFilter={mapFilter.change}
        onBottomChange={setTopBarBottom}
      />
      <FiltersSheet
        visible={filtersOpen}
        filter={mapFilter.filter}
        trips={mapFilter.trips}
        discoveries={mapFilter.discoveries}
        onChange={mapFilter.change}
        onClose={() => setFiltersOpen(false)}
      />
      <TripStopSheet summary={stoppingTrip} onClose={closeTripStop} onChanged={reloadTrips} />
      <TripAutoStopSheet summary={trips.autoStopped} onChanged={reloadTrips} />
      {position && (
        <RecenterButton
          bottom={panelHeight + spacing.lg}
          onPress={() => camera.current?.flyTo({ center: [position.longitude, position.latitude] })}
        />
      )}
      {/* The launch scene covers the whole screen (charter), top bar and panel included. */}
      {!mapLoaded && <MapLoading failed={mapFailed} />}
    </View>
  );
}

// Room kept between the top bar and the panel for the recenter button, so nothing overlaps on small screens.
const RECENTER_ROOM = RECENTER_SIZE + spacing.lg * 2;

function panelMaxHeight(screenHeight: number, topBarBottom: number): number | undefined {
  if (screenHeight === 0) return undefined;
  return Math.max(screenHeight - topBarBottom - RECENTER_ROOM, 0);
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
});
