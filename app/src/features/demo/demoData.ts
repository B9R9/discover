import type { SharedWalk } from '@discover/shared';

// Données de démo pour tester l'app sans backend.
// Helsinki, France — coordonnées approximatives.

export const DEMO_WALKS: SharedWalk[] = [
  {
    id: 'demo-helsinki-centre',
    title: "Le centre d'Helsinki, de la gare à la cathédrale",
    description: 'Une balade audio à travers le centre historique d’Helsinki.',
    author: null,
    city: 'Helsinki',
    country: 'Finland',
    audioEnabled: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'demo-helsinki-suomenlinna',
    title: 'Suomenlinna, la forteresse maritime',
    description: 'Découvrez la forteresse de Suomenlinna et ses îlots.',
    author: null,
    city: 'Helsinki',
    country: 'Finland',
    audioEnabled: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'demo-helsinki-katajanokka',
    title: 'Katajanokka, le quartier Art Nouveau',
    description: 'Flânez dans les rues Art Nouveau de Katajanokka.',
    author: null,
    city: 'Helsinki',
    country: 'Finland',
    audioEnabled: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'demo-helsinki-design',
    title: 'Design et architecture d’Helsinki',
    description: 'Amos Rex, Oodi, Finlandia — les chefs-d’œuvre du design finlandais.',
    author: null,
    city: 'Helsinki',
    country: 'Finland',
    audioEnabled: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

export interface DemoPlace {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  category: string;
  description: string;
}

export const DEMO_PLACES: DemoPlace[] = [
  {
    id: 'demo-place-gare',
    name: 'Gare centrale d’Helsinki',
    latitude: 60.1719,
    longitude: 24.9414,
    category: 'transport',
    description: 'Le point de départ de nombreuses balades. Architecture Art Nouveau.',
  },
  {
    id: 'demo-place-cathedrale',
    name: 'Cathédrale d’Helsinki',
    latitude: 60.1704,
    longitude: 24.9525,
    category: 'patrimoine',
    description: 'La cathédrale luthérienne blanche dominant la place du Sénat.',
  },
  {
    id: 'demo-place-amos-rex',
    name: 'Amos Rex',
    latitude: 60.1756,
    longitude: 24.9354,
    category: 'musée',
    description: 'Musée d’art moderne avec une architecture spectaculaire.',
  },
  {
    id: 'demo-place-oodi',
    name: 'Bibliothèque Oodi',
    latitude: 60.1755,
    longitude: 24.9384,
    category: 'culture',
    description: 'Bibliothèque centrale moderne avec cinema et atelier.',
  },
  {
    id: 'demo-place-marche',
    name: 'Marché du port',
    latitude: 60.1668,
    longitude: 24.9584,
    description: 'Marché en plein air avec produits locaux et spécialités finlandaises.',
    category: 'gastronomie',
  },
  {
    id: 'demo-place-suomenlinna',
    name: 'Forteresse de Suomenlinna',
    latitude: 60.1454,
    longitude: 24.9913,
    category: 'patrimoine',
    description: 'Forteresse maritime classée à l’UNESCO, accessible en ferry.',
  },
  {
    id: 'demo-place-uspenski',
    name: 'Cathédrale orthodoxe Uspenski',
    latitude: 60.1678,
    longitude: 24.9501,
    category: 'patrimoine',
    description: 'Cathédrale orthodoxe en brique rouge sur la colline de Katajanokka.',
  },
  {
    id: 'demo-place-tellonmaki',
    name: 'Parc Tölö',
    latitude: 60.1892,
    longitude: 24.9216,
    category: 'nature',
    description: 'Grand parc urbain avec lac, pistes de course et aire de jeux.',
  },
];

export const DEMO_AREAS = [
  {
    id: 'helsinki',
    name: 'Helsinki',
    departmentId: 'helsinki',
  },
];
