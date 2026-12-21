// Balades Helsinki depuis discover-main/server/walks/
// Format : { name: string, waypoints: [longitude, latitude][] }
// Les tracés sont calculés via OSRM (API gratuite, suit les routes piétonnes).

import helsinkiArchitecture from '../../../assets/walks/helsinki-architecture.json';
import helsinkiCentre from '../../../assets/walks/helsinki-centre.json';
import helsinkiDesign from '../../../assets/walks/helsinki-design.json';
import helsinkiHalles from '../../../assets/walks/helsinki-halles.json';
import helsinkiJardins from '../../../assets/walks/helsinki-jardins.json';
import helsinkiKaivopuisto from '../../../assets/walks/helsinki-kaivopuisto.json';
import helsinkiKallioBars from '../../../assets/walks/helsinki-kallio-bars.json';
import helsinkiKallio from '../../../assets/walks/helsinki-kallio.json';
import helsinkiKatajanokkaJugend from '../../../assets/walks/helsinki-katajanokka-jugend.json';
import helsinkiSaunasMer from '../../../assets/walks/helsinki-saunas-mer.json';
import helsinkiSeurasaari from '../../../assets/walks/helsinki-seurasaari.json';
import helsinkiSibelius from '../../../assets/walks/helsinki-sibelius.json';
import helsinkiStreetArt from '../../../assets/walks/helsinki-street-art.json';
import helsinkiSuomenlinna from '../../../assets/walks/helsinki-suomenlinna.json';
import helsinkiToolonlahti from '../../../assets/walks/helsinki-toolonlahti.json';

interface WalkData {
  name: string;
  waypoints: [number, number][];
}

const walksData: WalkData[] = [
  helsinkiArchitecture,
  helsinkiCentre,
  helsinkiDesign,
  helsinkiHalles,
  helsinkiJardins,
  helsinkiKaivopuisto,
  helsinkiKallioBars,
  helsinkiKallio,
  helsinkiKatajanokkaJugend,
  helsinkiSaunasMer,
  helsinkiSeurasaari,
  helsinkiSibelius,
  helsinkiStreetArt,
  helsinkiSuomenlinna,
  helsinkiToolonlahti,
];

// Appelle OSRM pour obtenir la géométrie piétonne entre les waypoints.
// OSRM public : https://router.project-osrm.org (gratuit, pas de clé)
async function fetchRouteGeometry(waypoints: [number, number][]): Promise<[number, number][]> {
  if (waypoints.length < 2) return waypoints;
  const coords = waypoints.map(([lon, lat]) => `${lon},${lat}`).join(';');
  const url = `https://router.project-osrm.org/route/v1/foot/${coords}?geometries=geojson&overview=full`;
  try {
    const res = await fetch(url);
    const data = await res.json();
    if (data.code === 'Ok' && data.routes?.[0]?.geometry?.coordinates) {
      return data.routes[0].geometry.coordinates as [number, number][];
    }
  } catch (e) {
    console.warn('OSRM route failed, fallback to waypoints', e);
  }
  // Fallback : retourne les waypoints directs
  return waypoints;
}

// Charge les géométries OSRM pour toutes les balades.
export async function loadWalksWithRoutes(): Promise<
  { id: string; name: string; coordinates: [number, number][] }[]
> {
  return Promise.all(
    walksData.map(async (walk, i) => {
      const coordinates = await fetchRouteGeometry(walk.waypoints);
      return { id: `walk-${i}`, name: walk.name, coordinates };
    }),
  );
}

// GeoJSON synchrone avec waypoints directs (fallback avant chargement OSRM)
export function getWalksGeoJSON(): GeoJSON.FeatureCollection {
  return {
    type: 'FeatureCollection',
    features: walksData.map((walk, i) => ({
      type: 'Feature',
      properties: { id: `walk-${i}`, name: walk.name },
      geometry: { type: 'LineString', coordinates: walk.waypoints },
    })),
  };
}

// Convertit au format SharedWalk pour l'onglet Balades
import type { SharedWalk, WalkStop } from '@discover/shared';

export function getSharedWalks(): SharedWalk[] {
  return walksData.map((walk, i) => {
    const stops: WalkStop[] = walk.waypoints.map((wp, j) => ({
      name: `Étape ${j + 1}`,
      position: wp,
    }));
    let distanceMeters = 0;
    for (let k = 1; k < walk.waypoints.length; k++) {
      const [lon1, lat1] = walk.waypoints[k - 1];
      const [lon2, lat2] = walk.waypoints[k];
      const dLat = ((lat2 - lat1) * Math.PI) / 180;
      const dLon = ((lon2 - lon1) * Math.PI) / 180;
      const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos((lat1 * Math.PI) / 180) *
          Math.cos((lat2 * Math.PI) / 180) *
          Math.sin(dLon / 2) *
          Math.sin(dLon / 2);
      distanceMeters += 6371000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    }
    return {
      id: `walk-${i}`,
      name: walk.name,
      pseudo: null,
      mine: false,
      path: walk.waypoints,
      pieces: [walk.waypoints],
      stops,
      distanceMeters: Math.round(distanceMeters),
      durationSeconds: Math.round((distanceMeters / 80) * 60),
      createdAt: new Date().toISOString(),
    };
  });
}

export const ALL_WALKS = walksData;
