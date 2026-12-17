import type { Trip } from '@/db/trips';
import { t } from '@/lib/i18n/t';

import { NO_TRIP, type MapFilter } from './mapFilter';

// « Tu vois : … » (spec filtres-carte 3.2).
export function filterLabel(filter: MapFilter, trips: readonly Trip[]): string {
  const parts: string[] = [];
  if (filter.trips.length === 1) {
    const [only] = filter.trips;
    parts.push(
      only === NO_TRIP
        ? t('filters.outsideTrips')
        : (trips.find((trip) => trip.id === only)?.name ?? ''),
    );
  } else if (filter.trips.length > 1) {
    parts.push(t('filters.manyTrips', { count: String(filter.trips.length) }));
  }
  if (filter.period !== 'all') parts.push(t(`filters.period.${filter.period}`).toLowerCase());
  return t('filters.youSee', { what: parts.join(', ') });
}

export function criteriaCount(filter: MapFilter): number {
  return (filter.trips.length > 0 ? 1 : 0) + (filter.period !== 'all' ? 1 : 0);
}
