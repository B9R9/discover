import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { ResolvedPlaceDetails } from '@/features/places/guideText';
import { t } from '@/lib/i18n/t';
import { fonts, radius, spacing, type ThemeColors } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

type TabKey = 'hook' | 'unusual' | 'classic' | 'tips';

// Compact switcher inside a map bubble: lets the visitor read the unusual story, classic history
// and on-site tips of a historical POI right from the map without opening the full screen first.
export function HistoricalPlaceTabs({
  details,
  maxLines = 4,
}: {
  details: ResolvedPlaceDetails;
  maxLines?: number;
}) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [tab, setTab] = useState<TabKey>('hook');

  const tabs = useMemo(() => {
    const items: { key: TabKey; label: string; body: string }[] = [
      { key: 'hook', label: t('place.tab.hook'), body: details.description },
    ];
    if (details.history) {
      items.push({
        key: 'unusual',
        label: t('place.tab.unusual'),
        body: details.history.unusual,
      });
      items.push({
        key: 'classic',
        label: t('place.tab.classic'),
        body: details.history.classic,
      });
    }
    if (details.tips) {
      items.push({
        key: 'tips',
        label: t('place.tab.tips'),
        body: details.tips,
      });
    }
    return items;
  }, [details]);

  if (tabs.length <= 1) {
    return <Text style={styles.text}>{details.description}</Text>;
  }

  const active = tabs.find((item) => item.key === tab) ?? tabs[0]!;
  return (
    <View style={styles.container}>
      <View style={styles.tabRow} accessibilityRole="tablist">
        {tabs.map((item) => {
          const selected = item.key === active.key;
          return (
            <Pressable
              key={item.key}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              onPress={() => setTab(item.key)}
              style={[
                styles.chip,
                selected
                  ? { backgroundColor: colors.ink, borderColor: colors.ink }
                  : { backgroundColor: colors.paperLight, borderColor: colors.ink },
              ]}
            >
              <Text style={[styles.chipLabel, { color: selected ? colors.paper : colors.ink }]}>
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <Text style={styles.text} numberOfLines={maxLines}>
        {active.body}
      </Text>
    </View>
  );
}

const createStyles = (c: ThemeColors) =>
  StyleSheet.create({
    container: { gap: spacing.xs },
    tabRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
    chip: {
      minHeight: 44,
      paddingHorizontal: spacing.md,
      paddingVertical: 6,
      borderRadius: radius.pill,
      borderWidth: 1.5,
      justifyContent: 'center',
    },
    chipLabel: { fontFamily: fonts.bodyBold, fontSize: 12 },
    text: { fontFamily: fonts.body, fontSize: 14, lineHeight: 21, color: c.ink },
  });
