import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Trip } from '@/db/trips';
import { criteriaCount, filterLabel } from '@/features/filters/filterLabel';
import { NO_FILTER, type MapFilter } from '@/features/filters/mapFilter';
import { t } from '@/lib/i18n/t';
import { fonts, radius, spacing, type ThemeColors } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

import { TripBanner } from './TripBanner';

interface MapTopBarProps {
  activeTrip: Trip | null;
  reminderDays: number | null;
  onStopTrip: (trip: Trip) => void;
  filter: MapFilter;
  trips: Trip[];
  shown: number;
  total: number;
  onOpenFilters: () => void;
  onChangeFilter: (next: MapFilter) => void;
  // Lowest point of the bar on screen: the places panel must stop above it.
  onBottomChange: (bottom: number) => void;
}

// Top of the map: the running trip, the filter pill, and while filtering, what is shown (spec filtres-carte 3.1, 3.2).
export function MapTopBar(props: MapTopBarProps) {
  const { activeTrip, onStopTrip, filter, trips, shown, total, onOpenFilters, onChangeFilter } =
    props;
  const { onBottomChange, reminderDays } = props;
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { top } = useSafeAreaInsets();
  const count = criteriaCount(filter);
  const label = filterLabel(filter, trips);
  const figures = t('filters.figures', { shown: String(shown), total: String(total) });

  return (
    <View
      style={[styles.bar, { top: top + spacing.sm }]}
      pointerEvents="box-none"
      onLayout={({ nativeEvent: { layout } }) => onBottomChange(layout.y + layout.height)}
    >
      {activeTrip && (
        <TripBanner trip={activeTrip} reminderDays={reminderDays} onStop={onStopTrip} />
      )}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          count === 0
            ? t('filters.pillLabelNone')
            : t('filters.pillLabel', { count: String(count) })
        }
        onPress={onOpenFilters}
        style={({ pressed }) => [styles.pill, pressed && styles.pressed]}
      >
        <Text style={styles.pillText}>
          {(count === 0
            ? t('filters.pill')
            : t('filters.pillCount', { count: String(count) })
          ).toUpperCase()}
        </Text>
      </Pressable>
      {count > 0 && (
        <View style={styles.banner}>
          <View
            style={styles.texts}
            accessible
            accessibilityLabel={t('filters.bannerLabel', { label, figures })}
          >
            <Text style={styles.label} numberOfLines={1}>
              {label}
            </Text>
            <Text style={styles.figures}>{figures}</Text>
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={() => onChangeFilter(NO_FILTER)}
            style={({ pressed }) => [styles.all, pressed && styles.pressed]}
          >
            <Text style={styles.allText}>{t('filters.seeAll').toUpperCase()}</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const createStyles = (c: ThemeColors) =>
  StyleSheet.create({
    bar: { position: 'absolute', left: spacing.md, right: spacing.md, gap: spacing.sm },
    pill: {
      alignSelf: 'flex-start',
      minHeight: 44,
      paddingHorizontal: spacing.md,
      borderWidth: 2,
      borderColor: c.ink,
      borderRadius: radius.card,
      backgroundColor: c.paperLight,
      justifyContent: 'center',
    },
    pillText: { fontFamily: fonts.stamp, fontSize: 13, letterSpacing: 1, color: c.ink },
    pressed: { opacity: 0.8 },
    banner: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
      padding: spacing.sm,
      backgroundColor: c.paperLight,
      borderRadius: radius.card,
    },
    texts: { flex: 1 },
    label: { fontFamily: fonts.bodyBold, fontSize: 15, lineHeight: 20, color: c.ink },
    figures: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: c.muted },
    all: {
      minHeight: 44,
      paddingHorizontal: spacing.md,
      borderWidth: 2,
      borderColor: c.ink,
      borderRadius: radius.card,
      justifyContent: 'center',
    },
    allText: { fontFamily: fonts.stamp, fontSize: 12, letterSpacing: 1, color: c.ink },
  });
