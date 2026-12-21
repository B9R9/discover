import {
  Camera,
  Map,
  GeoJSONSource,
  Layer,
  type CameraRef,
} from '@maplibre/maplibre-react-native';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { MapLoading } from '@/components/MapLoading';
import { DEFAULT_CENTER, DEFAULT_ZOOM } from '@/features/map/mapStyle';
import { DEMO_WALKS } from '@/features/demo/demoData';
import { GUIDE_CATEGORIES, useGuidePlaces } from '@/features/places/useGuidePlaces';
import { spacing, radius, fonts } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

// Style OpenStreetMap via MapLibre (tuiles OSM publiques).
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

// Couleurs par catégorie pour les points POI
const CATEGORY_COLORS: Record<string, string> = {
  'café': '#8B4513',
  'restaurant': '#CC5500',
  'musée': '#4169E1',
  'sauna': '#FF6347',
  'marché': '#32CD32',
  'parc': '#228B22',
};

// Mode démo : carte OSM avec POIs (CircleLayer), tracés de balades, toggles et FABs.
export function MapScreen() {
  const { colors } = useTheme();
  const guidePlaces = useGuidePlaces();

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
  const [mapLoaded, setMapLoaded] = useState(false);
  const [mapFailed, setMapFailed] = useState(false);
  const camera = useRef<CameraRef>(null);

  // Position simulée au centre d'Helsinki pour le mode démo
  const position = { latitude: 60.1699, longitude: 24.9384 };

  const selected = guidePlaces.find((p) => p.id === selectedId) ?? null;

  // Centre la carte sur Helsinki
  const centerHelsinki = () => {
    camera.current?.flyTo({ center: [24.9384, 60.1699], zoom: 13, duration: 500 });
  };

  const zoomIn = () => camera.current?.zoomTo(15, 300);
  const zoomOut = () => camera.current?.zoomTo(11, 300);

  // GeoJSON des POIs filtrés par catégorie active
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
          selected: p.id === selectedId,
        },
        geometry: {
          type: 'Point' as const,
          coordinates: [p.longitude, p.latitude],
        },
      })),
    };
  }, [guidePlaces, activeCategories, selectedId]);

  // GeoJSON des tracés de balades
  const walksGeoJSON = useMemo(() => {
    return {
      type: 'FeatureCollection' as const,
      features: showWalks
        ? DEMO_WALKS.map((walk) => ({
            type: 'Feature' as const,
            properties: { id: walk.id, name: walk.name },
            geometry: {
              type: 'LineString' as const,
              coordinates: walk.path,
            },
          }))
        : [],
    };
  }, [showWalks]);

  return (
    <View style={styles.screen}>
      <Map
        style={styles.screen}
        mapStyle={OSM_STYLE}
        logo={false}
        compass={false}
        attributionPosition={{ bottom: spacing.sm, right: spacing.sm }}
        onDidFinishLoadingMap={() => setMapLoaded(true)}
        onDidFailLoadingMap={() => setMapFailed(true)}
        onDidPressMap={async (e) => {
          // Détecte un tap sur un POI via les features à ce point
          const features = await camera.current?.queryRenderedFeaturesAtPoint([
            e.properties?.screenPointX ?? 0,
            e.properties?.screenPointY ?? 0,
          ], ['poi-points', 'poi-selected']);
          if (features && features.length > 0) {
            const props = features[0].properties as { id?: string } | undefined;
            if (props?.id) setSelectedId(props.id);
          } else {
            setSelectedId(null);
          }
        }}
      >
        <Camera ref={camera} initialViewState={{ center: DEFAULT_CENTER, zoom: DEFAULT_ZOOM }} />

        {/* Tracés des balades */}
        <GeoJSONSource id="walks" data={walksGeoJSON} />
        <Layer
          id="walks-line"
          type="line"
          source="walks"
          layout={{ 'line-cap': 'round', 'line-join': 'round' }}
          paint={{
            'line-color': colors.stamp,
            'line-width': 4,
            'line-opacity': 0.8,
            'line-dasharray': [2, 2],
          }}
        />

        {/* POIs en points GeoJSON */}
        <GeoJSONSource id="pois" data={placesGeoJSON} />
        <Layer
          id="poi-halo"
          type="circle"
          source="pois"
          paint={{
            'circle-radius': 14,
            'circle-color': colors.paperLight,
            'circle-stroke-width': 2,
            'circle-stroke-color': colors.ink,
          }}
        />
        <Layer
          id="poi-points"
          type="circle"
          source="pois"
          paint={{
            'circle-radius': 9,
            'circle-color': [
              'match',
              ['get', 'category'],
              'café', '#8B4513',
              'restaurant', '#CC5500',
              'musée', '#4169E1',
              'sauna', '#FF6347',
              'marché', '#32CD32',
              'parc', '#228B22',
              '#666666',
            ],
          }}
        />
        {/* Points sélectionnés plus grands */}
        <Layer
          id="poi-selected"
          type="circle"
          source="pois"
          filter={['==', ['get', 'selected'], true]}
          paint={{
            'circle-radius': 14,
            'circle-color': colors.stamp,
            'circle-stroke-width': 3,
            'circle-stroke-color': colors.ink,
          }}
        />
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
          <Pressable
            onPress={() => setShowWalks(!showWalks)}
            style={[
              styles.toggle,
              {
                backgroundColor: showWalks ? colors.stamp : colors.paperLight,
                borderColor: colors.ink,
              },
            ]}
          >
            <Text style={{ fontSize: 16 }}>🛤️</Text>
            <Text style={[styles.toggleLabel, { color: showWalks ? colors.paperLight : colors.ink }]}>
              Balades
            </Text>
          </Pressable>
        </ScrollView>
      </View>

      {/* Boutons ronds flottants à droite */}
      <View style={styles.fabColumn}>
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
        <Pressable
          onPress={centerHelsinki}
          style={[styles.fab, { backgroundColor: colors.paperLight, borderColor: colors.ink }]}
        >
          <Text style={{ fontSize: 20 }}>🎯</Text>
        </Pressable>
      </View>

      {/* Fenêtre d'info du lieu sélectionné */}
      {selected && (
        <View style={[styles.placeCard, { backgroundColor: colors.paperLight, borderColor: colors.ink }]}>
          <Pressable onPress={() => setSelectedId(null)} style={styles.closeButton}>
            <Text style={{ color: colors.ink, fontSize: 20 }}>✕</Text>
          </Pressable>
          <Text style={[styles.placeName, { color: colors.ink }]}>{selected.name}</Text>
          <Text style={[styles.placeCategory, { color: colors.muted }]}>{selected.category}</Text>
          <View style={styles.actionRow}>
            <Pressable
              onPress={() => {
                const url = `https://www.google.com/maps/dir/?api=1&destination=${selected.latitude},${selected.longitude}`;
                Linking.openURL(url);
              }}
              style={[styles.actionButton, { backgroundColor: colors.stamp }]}
            >
              <Text style={[styles.actionText, { color: colors.paperLight }]}>🚶 Y aller</Text>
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
  fabColumn: {
    position: 'absolute',
    right: spacing.md,
    top: '40%',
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
  placeName: {
    fontFamily: fonts.title,
    fontSize: 20,
    marginBottom: spacing.xs,
    paddingRight: spacing.xl,
  },
  placeCategory: {
    fontFamily: fonts.body,
    fontSize: 14,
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
