// Real-world ambience keys shared ONCE across all languages (never duplicated per fr/en/fi track).
// Rule from `.claude/lessons.md`: zero synthesized ambience; only verified field recordings (CC0 / public domain).
export const AMBIANCE_KEYS = [
  'cafe',
  'hall',
  'market',
  'park',
  'harbor',
  'sauna',
  'street',
  'winter',
] as const;

export type AmbianceKey = (typeof AMBIANCE_KEYS)[number];

export const AMBIANCE_VOLUME = 0.16;

const AMBIANCE_BY_CATEGORY: Readonly<Record<string, AmbianceKey>> = {
  café: 'cafe',
  restaurant: 'cafe',
  culture: 'hall',
  musée: 'hall',
  sauna: 'sauna',
  marché: 'market',
  parc: 'park',
  plage: 'harbor',
  shopping: 'street',
};

export function ambianceForCategory(category: string | null | undefined): AmbianceKey {
  if (!category) return 'street';
  return AMBIANCE_BY_CATEGORY[category] ?? 'street';
}

export function alternateVoice(index: number, explicit?: 'f' | 'm'): 'f' | 'm' {
  if (explicit === 'f' || explicit === 'm') return explicit;
  return index % 2 === 0 ? 'f' : 'm';
}
