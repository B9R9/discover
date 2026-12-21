import {
  Camera,
  Map,
  GeoJSONSource,
  Layer,
  Images,
  type CameraRef,
} from '@maplibre/maplibre-react-native';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import { MapLoading } from '@/components/MapLoading';
import { DEFAULT_CENTER, DEFAULT_ZOOM } from '@/features/map/mapStyle';
import { loadWalksWithRoutes, getSharedWalks } from '@/features/demo/demoWalks';
import { GUIDE_CATEGORIES, useGuidePlaces } from '@/features/places/useGuidePlaces';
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

// Mode démo : carte OSM avec POIs, balades avec routes OSRM, points D/A en GeoJSON.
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
  const [selectedWalkId, setSelectedWalkId] = useState<string | null>(null);
  const [mapLoaded, setMapLoaded] = useState(false);
  const [mapFailed, setMapFailed] = useState(false);
  const camera = useRef<CameraRef>(null);

  // Routes OSRM chargées (géométries suivant les rues piétonnes)
  const [walksRoutes, setWalksRoutes] = useState<
    { id: string; name: string; coordinates: [number, number][] }[]
  >([]);

  // Charge les routes OSRM au montage
  useEffect(() => {
    loadWalksWithRoutes().then(setWalksRoutes).catch(console.warn);
  }, []);

  // Position simulée au centre d'Helsinki pour le mode démo
  const position = { latitude: 60.1699, longitude: 24.9384 };

  const selected = guidePlaces.find((p) => p.id === selectedId) ?? null;
  const sharedWalks = useMemo(() => getSharedWalks(), []);
  const selectedWalk = sharedWalks.find((w) => w.id === selectedWalkId) ?? null;

  const centerHelsinki = () => {
    camera.current?.flyTo({ center: [24.9384, 60.1699], zoom: 13, duration: 500 });
  };

  const zoomIn = () => camera.current?.zoomTo(15, 300);
  const zoomOut = () => camera.current?.zoomTo(11, 300);

  // Icône emoji par catégorie (pour la fenêtre d'info)
  const categoryIcon = (cat: string | null): string => {
    const found = GUIDE_CATEGORIES.find((c) => c.key === cat);
    return found?.icon || '📍';
  };

  // Description courte du POI depuis guide.json (fr/en)
  const selectedDescription = useMemo(() => {
    if (!selected) return null;
    const raw = guide as unknown as Array<{ id: string; fr: string; en: string }>;
    const found = raw.find((g) => g.id === selected.id);
    if (!found) return null;
    // Langue française par défaut en mode démo
    return found.fr || found.en;
  }, [selected]);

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

  // GeoJSON des tracés de balades avec routes OSRM + points D/A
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
      geometry: {
        type: 'LineString' as const,
        coordinates: route.coordinates,
      },
    }));
    // Points de départ (vert) et d'arrivée (rouge)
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
          const point = e.properties?.screenPoint;
          if (!point) return;
          const [x, y] = [point.x, point.y];

          // Priorité aux POIs
          const poiFeatures = await camera.current?.queryRenderedFeaturesAtPoint(
            [x, y],
            ['poi-icons', 'poi-selected'],
          );
          if (poiFeatures && poiFeatures.length > 0) {
            const props = poiFeatures[0].properties as { id?: string } | undefined;
            if (props?.id) {
              setSelectedId(props.id);
              setSelectedWalkId(null);
              return;
            }
          }

          // Puis les balades (lignes et points D/A)
          if (showWalks) {
            const walkFeatures = await camera.current?.queryRenderedFeaturesAtPoint(
              [x, y],
              ['walks-line', 'walks-outline', 'walk-start', 'walk-end'],
            );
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

          // Clic sur vide : désélectionne tout
          setSelectedId(null);
          setSelectedWalkId(null);
        }}
      >
        <Camera ref={camera} initialViewState={{ center: DEFAULT_CENTER, zoom: DEFAULT_ZOOM }} />

        {/* Enregistre les images PNG pour les SymbolLayer */}
        <Images images={POI_IMAGES} />

        {/* Tracés des balades — contour blanc puis ligne orange */}
        <GeoJSONSource id="walks" data={walksGeoJSON} />
        <Layer
          id="walks-outline"
          type="line"
          source="walks"
          filter={['==', ['get', 'kind'], 'line']}
          layout={{ 'line-cap': 'round', 'line-join': 'round' }}
          paint={{
            'line-color': '#FFFFFF',
            'line-width': [
              'case',
              ['==', ['get', 'selected'], true],
              10,
              8,
            ],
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
            'line-width': [
              'case',
              ['==', ['get', 'selected'], true],
              6,
              4,
            ],
            'line-opacity': 1,
          }}
        />
        {/* Points de départ (vert) */}
        <Layer
          id="walk-start"
          type="circle"
          source="walks"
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
          id="walk-end"
          type="circle"
          source="walks"
          filter={['==', ['get', 'kind'], 'end']}
          paint={{
            'circle-radius': 10,
            'circle-color': '#D63031',
            'circle-stroke-width': 2,
            'circle-stroke-color': '#FFFFFF',
          }}
        />

        {/* POIs avec images PNG via SymbolLayer */}
        <GeoJSONSource id="pois" data={placesGeoJSON} />
        {/* Halo autour de chaque POI */}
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
        {/* Halo pour le POI sélectionné */}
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

      {/* Boutons ronds flottants à droite (zoom/centre) */}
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
              onPress={() => {
                if (selectedWalk.path.length > 0) {
                  const [lon, lat] = selectedWalk.path[0];
                  const last = selectedWalk.path[selectedWalk.path.length - 1];
                  const url = `https://www.google.com/maps/dir/?api=1&origin=${lat},${lon}&destination=${last[1]},${last[0]}`;
                  Linking.openURL(url);
                }
              }}
              style={[styles.actionButton, { backgroundColor: colors.stamp }]}
            >
              <Text style={[styles.actionText, { color: colors.paperLight }]}>🚶 Itinéraire</Text>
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
