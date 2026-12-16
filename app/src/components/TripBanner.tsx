import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { Trip } from '@/db/trips';
import { dateLocale } from '@/lib/i18n/language';
import { t } from '@/lib/i18n/t';
import { fonts, radius, spacing, type ThemeColors } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

import { Stamp } from './Stamp';

interface TripBannerProps {
  trip: Trip;
  // Set when the trip has gone 3 days without a new place: the banner asks if it still runs (spec voyage 3.6).
  reminderDays: number | null;
  onStop: (trip: Trip) => void;
}

// On top of the map while a trip runs (in MapTopBar). The stamp is decoration: the row label carries the information.
export function TripBanner({ trip, reminderDays, onStop }: TripBannerProps) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const since = new Date(trip.startedAt).toLocaleDateString(dateLocale(), {
    day: 'numeric',
    month: 'long',
    timeZone: trip.startedTz,
  });
  const reminder = reminderDays === null ? null : t('trips.stillOn', { days: reminderDays });
  return (
    <View style={styles.banner}>
      <View
        style={styles.texts}
        accessible
        accessibilityLabel={[t('trips.bannerLabel', { name: trip.name, since }), reminder]
          .filter(Boolean)
          .join(' ')}
      >
        <View style={styles.row}>
          <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
            <Stamp label={t('trips.stamp')} tilt={-3} />
          </View>
          <Text style={styles.name} numberOfLines={1}>
            {trip.name}
          </Text>
        </View>
        {reminder && <Text style={styles.reminder}>{reminder}</Text>}
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('trips.stopLabel')}
        onPress={() => onStop(trip)}
        style={({ pressed }) => [styles.stop, pressed && styles.pressed]}
      >
        <Text style={styles.stopText}>{t('trips.stopShort').toUpperCase()}</Text>
      </Pressable>
    </View>
  );
}

const createStyles = (c: ThemeColors) =>
  StyleSheet.create({
    banner: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
      padding: spacing.sm,
      backgroundColor: c.paperLight,
      borderRadius: radius.card,
      shadowColor: c.ink,
      shadowOpacity: 0.14,
      shadowRadius: 0,
      shadowOffset: { width: 0, height: 2 },
      elevation: 2,
    },
    texts: { flex: 1, gap: spacing.xs },
    row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
    reminder: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: c.ink },
    name: { flex: 1, fontFamily: fonts.stamp, fontSize: 15, color: c.ink },
    stop: {
      minHeight: 44,
      minWidth: 44,
      paddingHorizontal: spacing.md,
      borderWidth: 2,
      borderColor: c.ink,
      borderRadius: radius.card,
      justifyContent: 'center',
    },
    pressed: { opacity: 0.8 },
    stopText: { fontFamily: fonts.stamp, fontSize: 13, letterSpacing: 1, color: c.ink },
  });
