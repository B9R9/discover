import type { CityId } from '@/features/city/cities';

import moodsHelsinki from './moods.json';
import moodsParis from './moodsParis.json';
import moodsPorvoo from './moodsPorvoo.json';
import moodsTurku from './moodsTurku.json';
import moodsTampere from './moodsTampere.json';
import moodsRovaniemi from './moodsRovaniemi.json';
import moodsFiskars from './moodsFiskars.json';
import moodsBillnas from './moodsBillnas.json';
import moodsMathildedal from './moodsMathildedal.json';
import moodsBlancMesnil from './moodsBlancMesnil.json';
import moodsBordeaux from './moodsBordeaux.json';
import moodsNewYork from './moodsNewYork.json';

export interface Mood {
  key: string;
  fr: string;
  en: string;
  tip: string;
  hint: string;
  // Guide places, in the order to show them.
  ids: string[];
}

export const MOODS: Partial<Record<CityId, Mood[]>> = {
  helsinki: moodsHelsinki,
  paris: moodsParis,
  porvoo: moodsPorvoo,
  turku: moodsTurku,
  tampere: moodsTampere,
  rovaniemi: moodsRovaniemi,
  fiskars: moodsFiskars,
  billnas: moodsBillnas,
  mathildedal: moodsMathildedal,
  'blanc-mesnil': moodsBlancMesnil,
  bordeaux: moodsBordeaux,
  'new-york': moodsNewYork,
};

// Each city keeps its own local picks. Helsinki's key is older than the second city.
export const HOST_PICKS_KEY: Partial<
  Record<
    CityId,
    | 'hostDemo'
    | 'hostDemoParis'
    | 'hostDemoPorvoo'
    | 'hostDemoTurku'
    | 'hostDemoTampere'
    | 'hostDemoRovaniemi'
    | 'hostDemoFiskars'
    | 'hostDemoBillnas'
    | 'hostDemoMathildedal'
    | 'hostDemoBlancMesnil'
    | 'hostDemoBordeaux'
    | 'hostDemoNewYork'
  >
> = {
  helsinki: 'hostDemo',
  paris: 'hostDemoParis',
  porvoo: 'hostDemoPorvoo',
  turku: 'hostDemoTurku',
  tampere: 'hostDemoTampere',
  rovaniemi: 'hostDemoRovaniemi',
  fiskars: 'hostDemoFiskars',
  billnas: 'hostDemoBillnas',
  mathildedal: 'hostDemoMathildedal',
  'blanc-mesnil': 'hostDemoBlancMesnil',
  bordeaux: 'hostDemoBordeaux',
  'new-york': 'hostDemoNewYork',
};

// Places seen in 20 to 30 minutes, for the "one hour" mood. The others take 30 to 45.
export const SHORT_STOPS = [
  'hel-0',
  'hel-2',
  'hel-8',
  'hel-34',
  'par-0',
  'par-1',
  'par-2',
  'por-0',
  'por-1',
  'por-2',
  'tur-0',
  'tur-2',
  'tur-5',
  'tam-0',
  'tam-1',
  'tam-6',
  'rov-1',
  'rov-2',
  'rov-3',
  'fisk-0',
  'fisk-3',
  'fisk-5',
  'bil-0',
  'bil-2',
  'bil-1',
  'mat-0',
  'mat-1',
  'mat-4',
  'blo-0',
  'blo-2',
  'blo-4',
  'bor-0',
  'bor-7',
  'bor-5',
  'nyc-0',
  'nyc-1',
  'nyc-3',
  'nyc-5',
];
