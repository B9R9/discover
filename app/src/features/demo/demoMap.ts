import type { StyleSpecification } from '@maplibre/maplibre-react-native';

// Style OpenStreetMap via MapLibre (tuiles OSM publics).
export const OSM_STYLE: StyleSpecification = {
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

// Images PNG des marqueurs POI (emoji Twemoji en couleur).
// Culture, plage et shopping réutilisent les icônes existantes tant que de nouveaux PNG ne sont pas ajoutés.
export const POI_IMAGES = {
  'poi-café': require('@/assets/poi-markers/poi-café.png'),
  'poi-restaurant': require('@/assets/poi-markers/poi-restaurant.png'),
  'poi-musée': require('@/assets/poi-markers/poi-musée.png'),
  'poi-culture': require('@/assets/poi-markers/poi-musée.png'),
  'poi-sauna': require('@/assets/poi-markers/poi-sauna.png'),
  'poi-marché': require('@/assets/poi-markers/poi-marché.png'),
  'poi-parc': require('@/assets/poi-markers/poi-parc.png'),
  'poi-plage': require('@/assets/poi-markers/poi-parc.png'),
  'poi-shopping': require('@/assets/poi-markers/poi-marché.png'),
  'poi-event': require('@/assets/poi-markers/poi-event.png'),
  'poi-default': require('@/assets/poi-markers/poi-default.png'),
};
