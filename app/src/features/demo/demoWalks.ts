// Balades Helsinki depuis discover-main/server/walks/
// Format : { name: string, waypoints: [longitude, latitude][] }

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

// Convertit en GeoJSON FeatureCollection pour la carte
export function getWalksGeoJSON(): GeoJSON.FeatureCollection {
  return {
    type: 'FeatureCollection',
    features: walksData.map((walk, i) => ({
      type: 'Feature',
      properties: {
        id: `walk-${i}`,
        name: walk.name,
      },
      geometry: {
        type: 'LineString',
        coordinates: walk.waypoints,
      },
    })),
  };
}

export const ALL_WALKS = walksData;
