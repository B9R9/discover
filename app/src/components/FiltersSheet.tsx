import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { DiscoveryKey } from '@/db/discoveries';
import type { Trip } from '@/db/trips';
import { NO_FILTER, NO_TRIP, PERIODS, type MapFilter } from '@/features/filters/mapFilter';
import { t } from '@/lib/i18n/t';
import { fonts, spacing, type ThemeColors } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

import { Button } from './Button';
import { CheckRow } from './CheckRow';
import { FilterChip } from './FilterChip';
import { Sheet } from './Sheet';

interface FiltersSheetProps {
  visible: boolean;
  filter: MapFilter;
  trips: Trip[];
  discoveries: DiscoveryKey[];
  onChange: (next: MapFilter) => void;
  onClose: () => void;
}

function placesHint(count: number): string {
  if (count === 0) return t('filters.noPlaceYet');
  return count === 1 ? t('trips.onePlace') : t('trips.places', { count: String(count) });
}

// « Ce que tu vois »: choices apply at once, the map behind is already filtered (spec filtres-carte 3.3).
export function FiltersSheet({
  visible,
  filter,
  trips,
  discoveries,
  onChange,
  onClose,
}: FiltersSheetProps) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const counts = useMemo(() => {
    const byTrip = new Map<string, number>();
    for (const { tripId } of discoveries) {
      const key = tripId ?? NO_TRIP;
      byTrip.set(key, (byTrip.get(key) ?? 0) + 1);
    }
    return byTrip;
  }, [discoveries]);
  // The running trip first (spec 3.3), then the newest.
  const ordered = [...trips].sort(
    (a, b) =>
      Number(b.status === 'active') - Number(a.status === 'active') || b.startedAt - a.startedAt,
  );

  function toggle(id: string) {
    const trips = filter.trips.includes(id)
      ? filter.trips.filter((other) => other !== id)
      : [...filter.trips, id];
    onChange({ ...filter, trips });
  }

  return (
    <Sheet visible={visible} title={t('filters.title')} onClose={onClose}>
      <Text style={styles.hint}>{t('filters.intro')}</Text>
      <Text style={styles.section}>{t('filters.trips')}</Text>
      <View>
        <CheckRow
          label={t('filters.allPlaces')}
          checked={filter.trips.length === 0}
          onPress={() => onChange({ ...filter, trips: [] })}
        />
        {ordered.map((trip) => (
          <CheckRow
            key={trip.id}
            label={trip.name}
            hint={
              trip.status === 'active'
                ? `${t('filters.running')} · ${placesHint(counts.get(trip.id) ?? 0)}`
                : placesHint(counts.get(trip.id) ?? 0)
            }
            checked={filter.trips.includes(trip.id)}
            onPress={() => toggle(trip.id)}
          />
        ))}
        <CheckRow
          label={t('filters.outsideTrips')}
          hint={placesHint(counts.get(NO_TRIP) ?? 0)}
          checked={filter.trips.includes(NO_TRIP)}
          onPress={() => toggle(NO_TRIP)}
        />
      </View>
      <Text style={styles.section}>{t('filters.periodTitle')}</Text>
      <View style={styles.chips}>
        {PERIODS.map((period) => (
          <FilterChip
            key={period}
            label={t(`filters.period.${period}`)}
            selected={filter.period === period}
            onPress={() => onChange({ ...filter, period })}
          />
        ))}
      </View>
      <Button label={t('filters.showMap')} onPress={onClose} />
      <Button label={t('filters.reset')} onPress={() => onChange(NO_FILTER)} variant="secondary" />
    </Sheet>
  );
}

const createStyles = (c: ThemeColors) =>
  StyleSheet.create({
    hint: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: c.muted },
    section: { fontFamily: fonts.stamp, fontSize: 15, color: c.ink, marginTop: spacing.sm },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  });
