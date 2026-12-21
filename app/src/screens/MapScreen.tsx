import { Camera, Map, MarkerView, type CameraRef } from '@maplibre/maplibre-react-native';
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { MapLoading } from '@/components/MapLoading';
import { RecenterButton } from '@/components/RecenterButton';
import { UserDot } from '@/components/UserDot';
import { useLocationTracking } from '@/features/location/useLocationTracking';
import { DEFAULT_CENTER, DEFAULT_ZOOM } from '@/features/map/mapStyle';
import { useMapStyle } from '@/features/map/useMapStyle';
import { GUIDE_CATEGORIES, useGuidePlaces } from '@/features/places/useGuidePlaces';
import { spacing, radius, fonts } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

// Mode démo : carte simplifiée avec POIs de guide.json + toggles par catégorie.
export function MapScreen() {
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const [look, reloadMapStyle] = useMapStyle(db);
  const location = useLocationTracking(db);
  const position = location?.coords ?? null;
  const guidePlaces = useGuidePlaces();

  // Toggles par catégorie
  const [activeCategories, setActiveCategories] = useState<string[]>(
    GUIDE_CATEGORIES.map((c) => c.key),
  );

  const toggleCategory = (key: string) => {
    setActiveCategories((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key],
    );
  };

  // Filtre les places par catégorie active
  const shownPlaces = useMemo(() => {
    return guidePlaces.filter((p) => activeCategories.includes(p.category || 'autre'));
  }, [guidePlaces, activeCategories]);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mapLoaded, setMapLoaded] = useState(false);
  const [mapFailed, setMapFailed] = useState(false);
  const camera = useRef<CameraRef>(null);
  const hasFix = position !== null;

  useFocusEffect(reloadMapStyle);

  useEffect(() => {
    if (!position) return;
    camera.current?.jumpTo({ center: [position.longitude, position.latitude] });
  }, [hasFix]);

  const selected = guidePlaces.find((p) => p.id === selectedId) ?? null;

  // Icône par catégorie
  const categoryIcon = (cat: string | null): string => {
    const found = GUIDE_CATEGORIES.find((c) => c.key === cat);
    return found?.icon || '📍';
  };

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
        {shownPlaces.map((place) => (
          <MarkerView
            key={place.id}
            coordinate={[place.longitude, place.latitude]}
            onPress={() => setSelectedId(place.id)}
          >
            <View style={[styles.marker, { backgroundColor: selectedId === place.id ? colors.stamp : colors.paperLight, borderColor: colors.ink }]}>
              <Text style={{ fontSize: 18 }}>{categoryIcon(place.category)}</Text>
            </View>
          </MarkerView>
        ))}
        {position && <UserDot {...position} colors={look.colors} />}
      </Map>

      {/* Toggles de catégories en haut */}
      <View style={[styles.topBar, { backgroundColor: colors.paperLight, borderColor: colors.ink }]}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.togglesRow}>
          {GUIDE_CATEGORIES.map((cat) => {
            const active = activeCategories.includes(cat.key);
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
          <Pressable onPress={() => setSelectedId(null)} style={styles.closeButton}>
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
  marker: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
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
