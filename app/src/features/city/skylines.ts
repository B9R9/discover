import type { CityId } from './cities';

// 1260 x 1020, the quay at 600: the city is above, the water below.
export const SKYLINES: Partial<Record<CityId, number>> = {
  helsinki: require('../../../assets/images/helsinki.png') as number,
  paris: require('../../../assets/images/paris.png') as number,
  porvoo: require('../../../assets/images/porvoo.png') as number,
  turku: require('../../../assets/images/turku.png') as number,
  tampere: require('../../../assets/images/tampere.png') as number,
  rovaniemi: require('../../../assets/images/rovaniemi.png') as number,
  fiskars: require('../../../assets/images/fiskars.png') as number,
  billnas: require('../../../assets/images/billnas.png') as number,
  mathildedal: require('../../../assets/images/mathildedal.png') as number,
  'blanc-mesnil': require('../../../assets/images/blanc-mesnil.png') as number,
  bordeaux: require('../../../assets/images/bordeaux.png') as number,
  'new-york': require('../../../assets/images/new-york.png') as number,
};
