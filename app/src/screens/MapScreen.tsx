import { Camera, Map, type CameraRef } from '@maplibre/maplibre-react-native';
import type { PlaceId } from '@discover/shared';
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { MapLoading } from '@/components/MapLoading';
import { PlaceLayers } from '@/components/PlaceLayers';
import { RecenterButton, RECENTER_SIZE } from '@/components/RecenterButton';
import { UserDot } from '@/components/UserDot';
import { useLocationTracking } from '@/features/location/useLocationTracking';
import { DEFAULT_CENTER, DEFAULT_ZOOM } from '@/features/map/mapStyle';
import { useMapStyle } from '@/features/map/useMapStyle';
import { useGuidePlaces, GUIDE_CATEGORIES } from '@/features/places/useGuidePlaces';
import { useNearbyPlaces } from '@/features/places/useNearbyPlaces';
import { spacing, radius, fonts } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

// Mode démo : carte simplifiée avec POIs de guide.json + toggles par catégorie.
export function MapScreen() {
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const [look, reloadMapStyle] = useMapStyle(db);
  const location = useLocationTracking(db);
  const position = location?.coords ?? null;
  const { places: nearbyPlaces } = useNearbyPlaces(db, position);
  const guidePlaces = useGuidePlaces();

  // Combine les POIs de NearbyPlaces et de guide.json
  const allPlaces = useMemo(() => {
    const map = new Map<string, typeof nearbyPlaces[0]>();
    nearbyPlaces.forEach((p) => map.set(p.id, p));
    guidePlaces.forEach((p) => {
      if (!map.has(p.id)) map.set(p.id, p);
    });
    return Array.from(map.values());
  }, [nearbyPlaces, guidePlaces]);

  // Toggles par catégorie
  const [activeCategories, setActiveCategories] = useState<Set<string>>(
    new Set(GUIDE_CATEGORIES.map((c) => c.key)),
  );

  const toggleCategory = (key: string) => {
    setActiveCategories((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  // Filtre les places par catégorie active
  const shownPlaces = useMemo(() => {
    return allPlaces.filter((p) => activeCategories.has(p.category || 'autre'));
  }, [allPlaces, activeCategories]);

  const [selectedId, setSelectedId] = useState<PlaceId | null>(null);
  const [mapLoaded, setMapLoaded] = useState(false);
  const [mapFailed, setMapFailed] = useState(false);
  const camera = useRef<CameraRef>(null);
  const hasFix = position !== null;

  useFocusEffect(reloadMapStyle);

  useEffect(() => {
    if (!position) return;
    camera.current?.jumpTo({ center: [position.longitude, position.latitude] });
  }, [hasFix]);

  const selected = allPlaces.find((p) => p.id === selectedId) ?? null;

  return (
    <View style={styles.screen}>
      <Map
        style={styles.screen}
        mapStyle={look.mapStyle}
        logo={false}
        compass={false}
        attributionPosition={{ bottom: spacing.sm, right: spacing.sm }}
        onDidFinishLoadingMap={() => setMapLoaded(true)}
        onDidFailLoadingMap={() => setMapFailed(true)}
      >
        <Camera ref={camera} initialViewState={{ center: DEFAULT_CENTER, zoom: DEFAULT_ZOOM }} />
        <PlaceLayers
          places={shownPlaces}
          route={null}
          selectedId={selectedId}
          colors={look.colors}
          onSelect={setSelectedId}
          onOpenPile={(center, zoom) => camera.current?.easeTo({ center, zoom, duration: 400 })}
        />
        {position && <UserDot {...position} colors={look.colors} />}
      </Map>

      {/* Toggles de catégories en haut */}
      <View style={[styles.topBar, { backgroundColor: colors.paperLight, borderColor: colors.ink }]}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.togglesRow}>
          {GUIDE_CATEGORIES.map((cat) => {
            const active = activeCategories.has(cat.key);
            return (
              <Pressable
                key={cat.key}
                onPress={() => toggleCategory(cat.key)}
                style={[
                  styles.toggle,
                  {
                    backgroundColor: active ? colors.stamp : colors.paperLight,
                    borderColor: colors.ink,
                  },
                ]}
              >
                <Text style={{ fontSize: 16 }}>{cat.icon}</Text>
                <Text
                  style={[
                    styles.toggleLabel,
                    { color: active ? colors.paperLight : colors.ink },
                  ]}
                >
                  {cat.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {/* Carte d'info du lieu sélectionné */}
      {selected && (
        <View style={[styles.placeCard, { backgroundColor: colors.paperLight, borderColor: colors.ink }]}>
          <Text style={[styles.placeName, { color: colors.ink }]}>{selected.name}</Text>
          <Text style={[styles.placeCategory, { color: colors.muted }]}>{selected.category}</Text>
          <Pressable
            onPress={() => setSelectedId(null)}
            style={styles.closeButton}
          >
            <Text style={{ color: colors.ink, fontSize: 20 }}>✕</Text>
          </Pressable>
        </View>
      )}

      {/* Bouton recentrer */}
      {position && (
        <RecenterButton
          bottom={spacing.lg}
          right={spacing.lg}
          onPress={() => camera.current?.flyTo({ center: [position.longitude, position.latitude] })}
        />
      )}

      {!mapLoaded && <MapLoading failed={mapFailed} />}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  topBar: {
    position: 'absolute',
    top: spacing.lg,
    left: spacing.md,
    right: spacing.md,
    borderWidth: 2,
    borderRadius: radius.card,
    paddingVertical: spacing.sm,
  },
  togglesRow: {
    gap: spacing.sm,
    paddingHorizontal: spacing.sm,
  },
  toggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1.5,
  },
  toggleLabel: {
    fontFamily: fonts.bodyBold,
    fontSize: 13,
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
  placeName: {
    fontFamily: fonts.title,
    fontSize: 20,
    marginBottom: spacing.xs,
  },
  placeCategory: {
    fontFamily: fonts.body,
    fontSize: 14,
  },
  closeButton: {
    position: 'absolute',
    top: spacing.sm,
    right: spacing.sm,
    padding: spacing.xs,
  },
});
