import type { SharedWalk } from '@discover/shared';
import { StyleSheet, Text, View } from 'react-native';

import { walkTitle } from '@/features/city/cities';
import { formatDistance, formatWalkDuration } from '@/lib/format';
import { t } from '@/lib/i18n/t';
import { fonts, radius, spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

import { Button } from './Button';

interface ActiveWalkCardProps {
  walk: SharedWalk;
  // Places shown around the walk right now.
  places: number;
  // Null when the walk has nothing to listen to.
  onListen: (() => void) | null;
  onStop: () => void;
  // The map keeps its attribution above the card.
  onHeight: (height: number) => void;
}

// Stays at the bottom of the map while a walk is on: which one, and the way out.
export function ActiveWalkCard({ walk, places, onListen, onStop, onHeight }: ActiveWalkCardProps) {
  const { colors, nordic } = useTheme();
  const around =
    places === 0
      ? t('activeWalk.noPlace')
      : t(places === 1 ? 'activeWalk.onePlace' : 'activeWalk.places', { count: places });
  return (
    <View
      onLayout={({ nativeEvent }) => onHeight(nativeEvent.layout.height)}
      style={[
        styles.card,
        {
          backgroundColor: colors.paperWhite,
          shadowColor: colors.tabBar,
          borderRadius: nordic ? radius.md : radius.card,
        },
      ]}
    >
      <View>
        <Text
          style={[
            styles.kicker,
            { color: colors.postalText, fontFamily: nordic ? fonts.bodyBold : fonts.stamp },
          ]}
        >
          {t('activeWalk.on').toUpperCase()}
        </Text>
        <Text
          style={[styles.title, { color: colors.ink }]}
          accessibilityRole="header"
          numberOfLines={1}
        >
          {walkTitle(walk.name)}
        </Text>
        <Text style={[styles.stats, { color: colors.muted }]}>
          {[
            formatDistance(walk.distanceMeters),
            formatWalkDuration(walk.durationSeconds),
            around,
          ].join(' · ')}
        </Text>
      </View>
      <View style={styles.actions}>
        {onListen && (
          <View style={styles.action}>
            <Button label={t('activeWalk.listen')} onPress={onListen} />
          </View>
        )}
        <View style={styles.action}>
          <Button variant="secondary" label={t('activeWalk.stop')} onPress={onStop} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    position: 'absolute',
    left: spacing.md,
    right: spacing.md,
    bottom: spacing.lg,
    padding: spacing.md,
    gap: spacing.sm,
    shadowOpacity: 0.25,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  kicker: { fontSize: 12, letterSpacing: 1.6 },
  title: { fontFamily: fonts.title, fontSize: 19, lineHeight: 24 },
  stats: { fontFamily: fonts.bodyMedium, fontSize: 14, lineHeight: 20 },
  actions: { flexDirection: 'row', gap: spacing.sm },
  action: { flex: 1 },
});
