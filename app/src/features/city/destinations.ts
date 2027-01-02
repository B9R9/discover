export type CountryId = 'finland' | 'france' | 'usa';
export type DestinationKind = 'city' | 'art_village';

export const DESTINATION_IDS = [
  'helsinki',
  'porvoo',
  'turku',
  'tampere',
  'rovaniemi',
  'fiskars',
  'billnas',
  'mathildedal',
  'paris',
  'blanc-mesnil',
  'bordeaux',
  'new-york',
] as const;
export type DestinationId = (typeof DESTINATION_IDS)[number];

export interface Country {
  id: CountryId;
  flag: string;
  name: { fr: string; en: string; fi: string; sv: string };
  center: [number, number];
  zoom: number;
}

export interface Destination {
  id: DestinationId;
  countryId: CountryId;
  kind: DestinationKind;
  name: string;
  timeZone: string;
  // [longitude, latitude]
  center: [number, number];
  // [west, south, east, north]
  bounds: [number, number, number, number];
  // Whether this destination already has full bundled map data on the current client.
  bundled?: boolean;
  // Short subtitle in selector (e.g., art village heritage).
  tagline: { fr: string; en: string; fi: string };
}

export const COUNTRIES: readonly Country[] = [
  {
    id: 'finland',
    flag: '🇫🇮',
    name: { fr: 'Finlande', en: 'Finland', fi: 'Suomi', sv: 'Finland' },
    center: [24.94, 61.5],
    zoom: 5.2,
  },
  {
    id: 'france',
    flag: '🇫🇷',
    name: { fr: 'France', en: 'France', fi: 'Ranska', sv: 'Frankrike' },
    center: [1.5, 47.0],
    zoom: 5.3,
  },
  {
    id: 'usa',
    flag: '🇺🇸',
    name: { fr: 'États-Unis', en: 'United States', fi: 'Yhdysvallat', sv: 'USA' },
    center: [-74.006, 40.7128],
    zoom: 9.5,
  },
];

// All 12 destinations are autonomous (never merged into another city's bounds).
export const DESTINATIONS: readonly Destination[] = [
  // Finland — autonomous cities
  {
    id: 'helsinki',
    countryId: 'finland',
    kind: 'city',
    name: 'Helsinki',
    timeZone: 'Europe/Helsinki',
    center: [24.9384, 60.1699],
    bounds: [24.8, 60.1, 25.25, 60.3],
    bundled: true,
    tagline: {
      fr: 'Design, saunas marins et îles.',
      en: 'Design, seaside saunas and islands.',
      fi: 'Muotoilua, merisaunoja ja saaria.',
    },
  },
  {
    id: 'porvoo',
    countryId: 'finland',
    kind: 'city',
    name: 'Porvoo',
    timeZone: 'Europe/Helsinki',
    center: [25.665, 60.3932],
    bounds: [25.62, 60.37, 25.72, 60.42],
    bundled: true,
    tagline: {
      fr: 'Maisons en bois et greniers rouges.',
      en: 'Wooden old town and red riverside warehouses.',
      fi: 'Puutaloja ja punaisia ranta-aittoja.',
    },
  },
  {
    id: 'turku',
    countryId: 'finland',
    kind: 'city',
    name: 'Turku',
    timeZone: 'Europe/Helsinki',
    center: [22.2666, 60.4518],
    // OSM relation bounding box, including Ruissalo and Saaronniemi beach.
    bounds: [22.0661599, 60.3335222, 22.4581649, 60.7372962],
    bundled: true,
    tagline: {
      fr: 'Ancienne capitale au bord de l’Aura.',
      en: 'Former capital along the Aura River.',
      fi: 'Entinen pääkaupunki Aurajoen varrella.',
    },
  },
  {
    id: 'tampere',
    countryId: 'finland',
    kind: 'city',
    name: 'Tampere',
    timeZone: 'Europe/Helsinki',
    center: [23.761, 61.4978],
    bounds: [23.62, 61.44, 23.9, 61.55],
    bundled: true,
    tagline: {
      fr: 'Capitale du sauna et briques rouges.',
      en: 'Sauna capital and red-brick mills.',
      fi: 'Saunapääkaupunki ja punatiilitehtaat.',
    },
  },
  {
    id: 'rovaniemi',
    countryId: 'finland',
    kind: 'city',
    name: 'Rovaniemi',
    timeZone: 'Europe/Helsinki',
    center: [25.7294, 66.5039],
    bounds: [25.6, 66.45, 25.88, 66.56],
    bundled: true,
    tagline: {
      fr: 'Cercle polaire et architecture d’Aalto.',
      en: 'Arctic Circle and Alvar Aalto landmarks.',
      fi: 'Napapiiri ja Alvar Aallon arkkitehtuuria.',
    },
  },
  // Finland — art villages (ruukki)
  {
    id: 'fiskars',
    countryId: 'finland',
    kind: 'art_village',
    name: 'Fiskars',
    timeZone: 'Europe/Helsinki',
    center: [23.5435, 60.1303],
    bounds: [23.51, 60.11, 23.58, 60.15],
    bundled: true,
    tagline: {
      fr: 'Village d’artisans et forges de 1649.',
      en: 'Artisan village and historic 1649 ironworks.',
      fi: 'Taiteilijakylä ja vuoden 1649 ruukki.',
    },
  },
  {
    id: 'billnas',
    countryId: 'finland',
    kind: 'art_village',
    name: 'Billnäs',
    timeZone: 'Europe/Helsinki',
    center: [23.6494, 60.0882],
    bounds: [23.62, 60.07, 23.68, 60.11],
    bundled: true,
    tagline: {
      fr: 'Forge historique et ateliers d’art (1641).',
      en: 'Historic 1641 ironworks and craft studios.',
      fi: 'Historiallinen vuoden 1641 ruukkimiljöö.',
    },
  },
  {
    id: 'mathildedal',
    countryId: 'finland',
    kind: 'art_village',
    name: 'Mathildedal',
    timeZone: 'Europe/Helsinki',
    center: [22.9056, 60.2194],
    bounds: [22.87, 60.2, 22.94, 60.24],
    bundled: true,
    tagline: {
      fr: 'Village d’art, mer et alpagas près de Teijo.',
      en: 'Art village, coastal nature and alpacas by Teijo.',
      fi: 'Ruukkikylä, luontoa ja alpakoita Teijolla.',
    },
  },
  // France — autonomous cities
  {
    id: 'paris',
    countryId: 'france',
    kind: 'city',
    name: 'Paris',
    timeZone: 'Europe/Paris',
    center: [2.3488, 48.8606],
    bounds: [2.22, 48.81, 2.47, 48.91],
    bundled: true,
    tagline: {
      fr: 'Passages, marchés et scènes cultes.',
      en: 'Passages, markets and classic film streets.',
      fi: 'Kujia, toreja ja elokuvamaisemia.',
    },
  },
  {
    id: 'blanc-mesnil',
    countryId: 'france',
    kind: 'city',
    name: 'Le Blanc-Mesnil',
    timeZone: 'Europe/Paris',
    center: [2.4609, 48.9389],
    bounds: [2.43, 48.915, 2.49, 48.965],
    bundled: true,
    tagline: {
      fr: 'Grand parc urbain, cités-jardins et patrimoine.',
      en: 'Urban parklands, garden cities and local heritage.',
      fi: 'Puistoja, puutarhakaupunkeja ja paikallishistoriaa.',
    },
  },
  {
    id: 'bordeaux',
    countryId: 'france',
    kind: 'city',
    name: 'Bordeaux',
    timeZone: 'Europe/Paris',
    center: [-0.5792, 44.8378],
    bounds: [-0.65, 44.8, -0.51, 44.9],
    bundled: true,
    tagline: {
      fr: 'Quais, halles gourmandes et pierre blonde.',
      en: 'River quays, food halls and golden limestone.',
      fi: 'Jokirantaa, kauppahalleja ja kivipalatsia.',
    },
  },
  // USA — autonomous city
  {
    id: 'new-york',
    countryId: 'usa',
    kind: 'city',
    name: 'New York',
    timeZone: 'America/New_York',
    center: [-73.9857, 40.7484],
    bounds: [-74.05, 40.57, -73.7, 40.92],
    bundled: true,
    tagline: {
      fr: 'Bibliothèques, food courts et plages.',
      en: 'Libraries, food halls and beaches.',
      fi: 'Kirjastoja, food courteja ja rantoja.',
    },
  },
];

export function destinationsByCountry(countryId: CountryId): {
  cities: Destination[];
  artVillages: Destination[];
} {
  const list = DESTINATIONS.filter((d) => d.countryId === countryId);
  return {
    cities: list.filter((d) => d.kind === 'city'),
    artVillages: list.filter((d) => d.kind === 'art_village'),
  };
}

export function findDestination(id: string): Destination | null {
  return DESTINATIONS.find((d) => d.id === id) ?? null;
}
