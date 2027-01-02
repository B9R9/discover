import { useMemo } from 'react';

import { resolveEntitlements, type CityEntitlements } from './entitlements';
import { useStore } from './StoreProvider';

export function useEntitlements(cityId: string): CityEntitlements {
  const { productIds } = useStore();
  return useMemo(() => resolveEntitlements(productIds, cityId), [productIds, cityId]);
}
