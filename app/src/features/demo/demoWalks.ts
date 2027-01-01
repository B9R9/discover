// Balades d'Helsinki et de Paris, copiées de server/walks/
// Format : { name: string, waypoints: [longitude, latitude][] }
// Les tracés à pied viennent de features/walks/walkRoutes.ts.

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
import parisArtNouveauAuteuil from '../../../assets/walks/paris-art-nouveau-auteuil.json';
import parisBellevilleBars from '../../../assets/walks/paris-belleville-bars.json';
import parisCanalSaintMartin from '../../../assets/walks/paris-canal-saint-martin.json';
import parisCentre from '../../../assets/walks/paris-centre.json';
import parisCouleeVerte from '../../../assets/walks/paris-coulee-verte.json';
import parisFaubourgMarches from '../../../assets/walks/paris-faubourg-marches.json';
import parisMarais from '../../../assets/walks/paris-marais.json';
import parisMontmartre from '../../../assets/walks/paris-montmartre.json';
import parisPassagesCouverts from '../../../assets/walks/paris-passages-couverts.json';
import parisQuartierLatin from '../../../assets/walks/paris-quartier-latin.json';
import parisStreetArt13e from '../../../assets/walks/paris-street-art-13e.json';
import parisPereLachaise from '../../../assets/walks/paris-pere-lachaise.json';
import parisThermopyles from '../../../assets/walks/paris-thermopyles.json';
import parisPassagesSentier from '../../../assets/walks/paris-passages-sentier.json';
import parisAlleesMenilmontant from '../../../assets/walks/paris-allees-menilmontant.json';
import parisAlleesMouzaia from '../../../assets/walks/paris-allees-mouzaia.json';
import helsinkiParcCentral from '../../../assets/walks/helsinki-parc-central.json';
import helsinkiHuopalahtiMunkkiniemi from '../../../assets/walks/helsinki-huopalahti-munkkiniemi.json';
import helsinkiLammassaari from '../../../assets/walks/helsinki-lammassaari.json';
import helsinkiLauttasaari from '../../../assets/walks/helsinki-lauttasaari.json';
import helsinkiMustikkamaaPonts from '../../../assets/walks/helsinki-mustikkamaa-ponts.json';
import helsinkiRoihuvuori from '../../../assets/walks/helsinki-roihuvuori.json';
import helsinkiTooloLinnanmaki from '../../../assets/walks/helsinki-toolo-linnanmaki.json';
import helsinkiRivageSud from '../../../assets/walks/helsinki-rivage-sud.json';
import helsinkiUutela from '../../../assets/walks/helsinki-uutela.json';
import helsinkiAalto from '../../../assets/walks/helsinki-aalto.json';
import helsinkiSibeliusVie from '../../../assets/walks/helsinki-sibelius-vie.json';
import type { SharedWalk, WalkStop } from '@discover/shared';

import type { Db } from '@/db/types';
import { isInCity, type City } from '@/features/city/cities';
import { walkRoute } from '@/features/walks/walkRoutes';
import { distanceMeters } from '@/lib/geo';

interface WalkData {
  name: string;
  waypoints: [number, number][];
}

// JSON imports type a waypoint as number[]: demoWalks.test.ts checks that each one is a pair.
const walksData = [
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
  parisArtNouveauAuteuil,
  parisBellevilleBars,
  parisCanalSaintMartin,
  parisCentre,
  parisCouleeVerte,
  parisFaubourgMarches,
  parisMarais,
  parisMontmartre,
  parisPassagesCouverts,
  parisQuartierLatin,
  parisStreetArt13e,
  // Added at the end: a walk's id is its place in this list.
  parisPereLachaise,
  parisThermopyles,
  parisPassagesSentier,
  parisAlleesMenilmontant,
  parisAlleesMouzaia,
  helsinkiParcCentral,
  helsinkiHuopalahtiMunkkiniemi,
  helsinkiLammassaari,
  helsinkiLauttasaari,
  helsinkiMustikkamaaPonts,
  helsinkiRoihuvuori,
  helsinkiTooloLinnanmaki,
  helsinkiRivageSud,
  helsinkiUutela,
  helsinkiAalto,
  helsinkiSibeliusVie,
] as WalkData[];

// The ids stay the position in the whole list, so a walk keeps its id whatever the city shown.
export function cityWalks(city: City): { index: number; walk: WalkData }[] {
  return walksData
    .map((walk, index) => ({ index, walk }))
    .filter(({ walk }) => isInCity(city, walk.waypoints[0]!));
}

// Charge les tracés à pied des balades de la ville.
export async function loadWalksWithRoutes(
  db: Db,
  city: City,
): Promise<{ id: string; name: string; coordinates: [number, number][] }[]> {
  return Promise.all(
    cityWalks(city).map(async ({ walk, index: i }) => {
      const coordinates = await walkRoute(db, walk.waypoints);
      return { id: `walk-${i}`, name: walk.name, coordinates };
    }),
  );
}

// GeoJSON synchrone avec waypoints directs (avant le chargement des tracés)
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
function toSharedWalk(walk: WalkData, index: number, path: [number, number][]): SharedWalk {
  const stops: WalkStop[] = walk.waypoints.map((wp, j) => ({
    name: `Étape ${j + 1}`,
    position: wp,
  }));
  const point = ([longitude, latitude]: [number, number]) => ({ longitude, latitude });
  const meters = path
    .slice(1)
    .reduce((sum, next, k) => sum + distanceMeters(point(path[k]!), point(next)), 0);
  return {
    id: `walk-${index}`,
    name: walk.name,
    pseudo: null,
    mine: false,
    path,
    pieces: [path],
    stops,
    distanceMeters: Math.round(meters),
    durationSeconds: Math.round((meters / 80) * 60),
    createdAt: new Date().toISOString(),
  };
}

// Straight lines between the steps: what the screen shows until the routes are there.
export function getSharedWalks(city: City): SharedWalk[] {
  return cityWalks(city).map(({ walk, index }) => toSharedWalk(walk, index, walk.waypoints));
}

export function loadSharedWalks(db: Db, city: City): Promise<SharedWalk[]> {
  return Promise.all(
    cityWalks(city).map(async ({ walk, index }) =>
      toSharedWalk(walk, index, await walkRoute(db, walk.waypoints)),
    ),
  );
}

export const ALL_WALKS = walksData;
