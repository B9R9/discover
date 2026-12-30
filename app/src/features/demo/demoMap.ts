// Style OpenStreetMap via MapLibre (tuiles OSM publics).
export const OSM_STYLE = {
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
export const POI_IMAGES = {
  'poi-café': require('@/assets/poi-markers/poi-café.png'),
  'poi-restaurant': require('@/assets/poi-markers/poi-restaurant.png'),
  'poi-musée': require('@/assets/poi-markers/poi-musée.png'),
  'poi-sauna': require('@/assets/poi-markers/poi-sauna.png'),
  'poi-marché': require('@/assets/poi-markers/poi-marché.png'),
  'poi-parc': require('@/assets/poi-markers/poi-parc.png'),
  'poi-default': require('@/assets/poi-markers/poi-default.png'),
};

// Calcule un itinéraire piéton via OSRM entre deux points.
export async function fetchRoute(
  start: [number, number],
  end: [number, number],
): Promise<[number, number][] | null> {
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
