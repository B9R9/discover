import type { SharedWalk, WalkStop, Place } from '@discover/shared';

// Données de démo pour tester l'app sans backend.
// Helsinki, Finlande — coordonnées [longitude, latitude].

const HELSINKI_CENTRE: [number, number][] = [
  [24.9414, 60.1719], // Gare centrale
  [24.9438, 60.1700],
  [24.9465, 60.1685],
  [24.9501, 60.1678], // Cathédrale Uspenski
  [24.9525, 60.1704], // Cathédrale luthérienne
];

const SUOMENLINNA_PATH: [number, number][] = [
  [24.9584, 60.1668], // Marché du port
  [24.9700, 60.1600],
  [24.9913, 60.1454], // Suomenlinna
];

const KATAJANOKKA_PATH: [number, number][] = [
  [24.9525, 60.1704], // Cathédrale
  [24.9501, 60.1678], // Uspenski
  [24.9480, 60.1650],
];

const DESIGN_PATH: [number, number][] = [
  [24.9354, 60.1756], // Amos Rex
  [24.9384, 60.1755], // Oodi
  [24.9414, 60.1719], // Gare
];

function makeStops(positions: [number, number][]): WalkStop[] {
  const names = ['Gare centrale', 'Place du Sénat', 'Cathédrale', 'Port', 'Destination'];
  return positions.map((pos, i) => ({
    name: names[i] || `Étape ${i + 1}`,
    position: pos,
  }));
}

export const DEMO_WALKS: SharedWalk[] = [
  {
    id: 'demo-helsinki-centre',
    name: "Le centre d'Helsinki, de la gare à la cathédrale",
    pseudo: null,
    mine: false,
    path: HELSINKI_CENTRE,
    pieces: [HELSINKI_CENTRE],
    stops: makeStops(HELSINKI_CENTRE),
    distanceMeters: 1200,
    durationSeconds: 900,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'demo-helsinki-suomenlinna',
    name: 'Suomenlinna, la forteresse maritime',
    pseudo: null,
    mine: false,
    path: SUOMENLINNA_PATH,
    pieces: [SUOMENLINNA_PATH],
    stops: makeStops(SUOMENLINNA_PATH),
    distanceMeters: 3500,
    durationSeconds: 2700,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'demo-helsinki-katajanokka',
    name: 'Katajanokka, le quartier Art Nouveau',
    pseudo: null,
    mine: false,
    path: KATAJANOKKA_PATH,
    pieces: [KATAJANOKKA_PATH],
    stops: makeStops(KATAJANOKKA_PATH),
    distanceMeters: 800,
    durationSeconds: 600,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'demo-helsinki-design',
    name: 'Design et architecture d’Helsinki',
    pseudo: null,
    mine: false,
    path: DESIGN_PATH,
    pieces: [DESIGN_PATH],
    stops: makeStops(DESIGN_PATH),
    distanceMeters: 600,
    durationSeconds: 450,
    createdAt: new Date().toISOString(),
  },
];

export const DEMO_PLACES: Place[] = [
  {
    id: 'demo-place-gare',
    areaId: 'helsinki',
    name: 'Gare centrale d’Helsinki',
    latitude: 60.1719,
    longitude: 24.9414,
    category: 'transport',
    recommended: true,
  },
  {
    id: 'demo-place-cathedrale',
    areaId: 'helsinki',
    name: 'Cathédrale d’Helsinki',
    latitude: 60.1704,
    longitude: 24.9525,
    category: 'patrimoine',
    recommended: true,
  },
  {
    id: 'demo-place-amos-rex',
    areaId: 'helsinki',
    name: 'Amos Rex',
    latitude: 60.1756,
    longitude: 24.9354,
    category: 'musée',
    recommended: true,
  },
  {
    id: 'demo-place-oodi',
    areaId: 'helsinki',
    name: 'Bibliothèque Oodi',
    latitude: 60.1755,
    longitude: 24.9384,
    category: 'culture',
    recommended: false,
  },
  {
    id: 'demo-place-marche',
    areaId: 'helsinki',
    name: 'Marché du port',
    latitude: 60.1668,
    longitude: 24.9584,
    category: 'gastronomie',
    recommended: true,
  },
  {
    id: 'demo-place-suomenlinna',
    areaId: 'helsinki',
    name: 'Forteresse de Suomenlinna',
    latitude: 60.1454,
    longitude: 24.9913,
    category: 'patrimoine',
    recommended: true,
  },
  {
    id: 'demo-place-uspenski',
    areaId: 'helsinki',
    name: 'Cathédrale orthodoxe Uspenski',
    latitude: 60.1678,
    longitude: 24.9501,
    category: 'patrimoine',
    recommended: false,
  },
  {
    id: 'demo-place-tellonmaki',
    areaId: 'helsinki',
    name: 'Parc Tölö',
    latitude: 60.1892,
    longitude: 24.9216,
    category: 'nature',
    recommended: false,
  },
];
