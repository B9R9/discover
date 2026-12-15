import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Trip } from '@/db/trips';
import { t } from '@/lib/i18n/t';
import { fonts, radius, spacing, type ThemeColors } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

import { Stamp } from './Stamp';

interface TripBannerProps {
  trip: Trip;
  onStop: (trip: Trip) => void;
}

// On top of the map while a trip runs. The stamp is decoration: the row label carries the information.
export function TripBanner({ trip, onStop }: TripBannerProps) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { top } = useSafeAreaInsets();
  const since = new Date(trip.startedAt).toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'long',
    timeZone: trip.startedTz,
  });
  return (
    <View style={[styles.banner, { top: top + spacing.sm }]}>
      <View
        style={styles.texts}
        accessible
        accessibilityLabel={t('trips.bannerLabel', { name: trip.name, since })}
      >
        <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
          <Stamp label={t('trips.stamp')} tilt={-3} />
        </View>
        <Text style={styles.name} numberOfLines={1}>
          {trip.name}
        </Text>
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
      position: 'absolute',
      left: spacing.md,
      right: spacing.md,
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
    texts: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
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
