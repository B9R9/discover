import type { CityId } from '@/features/city/cities';

import moodsHelsinki from './moods.json';
import moodsParis from './moodsParis.json';

export interface Mood {
  key: string;
  fr: string;
  en: string;
  tip: string;
  hint: string;
  // Guide places, in the order to show them.
  ids: string[];
}

export const MOODS: Record<CityId, Mood[]> = { helsinki: moodsHelsinki, paris: moodsParis };

// Each city keeps its own local picks. Helsinki's key is older than the second city.
export const HOST_PICKS_KEY = { helsinki: 'hostDemo', paris: 'hostDemoParis' } as const;

// Places seen in 20 to 30 minutes, for the "one hour" mood. The others take 30 to 45.
export const SHORT_STOPS = ['hel-0', 'hel-2', 'hel-8', 'hel-34', 'par-0', 'par-1', 'par-2'];
