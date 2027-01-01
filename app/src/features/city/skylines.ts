import type { CityId } from './cities';

// 1260 x 1020, the quay at 600: the city is above, the water below.
export const SKYLINES: Record<CityId, number> = {
  helsinki: require('../../../assets/images/helsinki.png') as number,
  paris: require('../../../assets/images/paris.png') as number,
};
