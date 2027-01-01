import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { CitySwitch } from '@/components/CitySwitch';
import { FilterChip } from '@/components/FilterChip';
import { OutingsPanel } from '@/components/OutingsPanel';
import { Screen } from '@/components/Screen';
import { ScreenTitle } from '@/components/ScreenTitle';
import { WalksPanel } from '@/components/WalksPanel';
import { useCity } from '@/features/city/useCity';
import { FEATURES } from '@/features/flags/features';
import { t } from '@/lib/i18n/t';
import { fonts, spacing, type ThemeColors } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

type Segment = 'outings' | 'walks';

// One tab for what to do around: dated outings, and walks to take whenever.
export function OutingsScreen() {
  const { colors, nordic } = useTheme();
  const city = useCity();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [chosen, setSegment] = useState<Segment>('outings');
  // Without outings (after the v1), the tab is the walks alone, with no segments.
  const segment: Segment = FEATURES.outings ? chosen : 'walks';
  const [count, setCount] = useState(0);

  return (
    <Screen edges={['top', 'right', 'left']}>
      <Text style={styles.kicker}>
        {t(segment === 'outings' ? 'outings.kicker' : nordic ? city.countryLine : 'walks.kicker').toUpperCase()}
      </Text>
      <View style={styles.titleRow}>
        {nordic && segment === 'walks' ? (
          <Text accessibilityRole="header" style={styles.city}>{city.name}</Text>
        ) : (
          <ScreenTitle>{t(segment === 'outings' ? 'tabs.outings' : 'tabs.walks')}</ScreenTitle>
        )}
        {segment === 'outings' && <Text style={styles.count}>{t('outings.count', { count })}</Text>}
      </View>
      {FEATURES.outings ? (
        <View style={styles.segments} accessibilityRole="tablist">
          <FilterChip
            label={t('outings.segment.outings')}
            selected={segment === 'outings'}
            onPress={() => setSegment('outings')}
          />
          <FilterChip
            label={t('outings.segment.walks')}
            selected={segment === 'walks'}
            onPress={() => setSegment('walks')}
          />
        </View>
      ) : (
        <View style={styles.gap} />
      )}
      {segment === 'walks' && (
        <View style={styles.cities}>
          <CitySwitch />
        </View>
      )}
      {segment === 'outings' ? <OutingsPanel onCount={setCount} /> : <WalksPanel />}
    </Screen>
  );
}

const createStyles = (c: ThemeColors) =>
  StyleSheet.create({
    city: { color: c.ink, fontFamily: fonts.title, fontSize: 40 },
    kicker: { fontFamily: fonts.stamp, fontSize: 12, letterSpacing: 1.9, color: c.stamp },
    titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
    count: {
      fontFamily: fonts.hand,
      fontSize: 22,
      paddingBottom: spacing.xs,
      color: c.ink,
      transform: [{ rotate: '-3deg' }],
    },
    segments: { flexDirection: 'row', gap: spacing.sm, marginVertical: spacing.md },
    gap: { height: spacing.md },
    cities: { marginBottom: spacing.md },
  });
