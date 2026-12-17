import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { getSetting, setSetting } from '@/db/settings';
import { LANTERN_RANGES, type LanternRange } from '@/features/fog/lanternRange';
import { t } from '@/lib/i18n/t';
import { fonts, radius, spacing, type ThemeColors } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

// « Portée de la lanterne »: five notches, read by screen readers as one adjustable control.
// The map redraws itself within a few seconds (useFog reads the setting on each refresh).
export function LanternRangeSection() {
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [range, setRange] = useState<LanternRange | null>(null);

  useEffect(() => {
    getSetting(db, 'lanternRange').then(setRange);
  }, [db]);

  if (range === null) return null;
  const index = LANTERN_RANGES.indexOf(range);
  const valueText = t('lantern.value', {
    name: t(`lantern.notch.${range}`),
    meters: String(range),
  });

  function choose(next: LanternRange | undefined) {
    if (next === undefined || next === range) return;
    setRange(next);
    setSetting(db, 'lanternRange', next).catch(console.warn);
  }

  return (
    <View style={styles.section}>
      <View style={styles.header}>
        <Text style={styles.label}>{t('lantern.title')}</Text>
        <Text style={styles.value}>{valueText}</Text>
      </View>
      <Text style={styles.hint}>{t('lantern.hint')}</Text>
      <View
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={t('lantern.title')}
        accessibilityValue={{
          text: t('lantern.spoken', { name: t(`lantern.notch.${range}`), meters: String(range) }),
        }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={({ nativeEvent }) =>
          choose(LANTERN_RANGES[index + (nativeEvent.actionName === 'increment' ? 1 : -1)])
        }
        style={styles.notches}
      >
        {LANTERN_RANGES.map((notch) => {
          const chosen = notch === range;
          return (
            <Pressable
              key={notch}
              onPress={() => choose(notch)}
              style={[styles.notch, chosen && styles.chosen]}
            >
              {/* Not color alone: the chosen notch is filled and its text is bold. */}
              <Text style={[styles.notchText, chosen && styles.chosenText]}>{notch}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const createStyles = (c: ThemeColors) =>
  StyleSheet.create({
    section: { marginTop: spacing.md, marginBottom: spacing.sm },
    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
    label: { fontFamily: fonts.stamp, fontSize: 15, color: c.ink },
    value: { fontFamily: fonts.stamp, fontSize: 13, color: c.ink },
    hint: {
      fontFamily: fonts.body,
      fontSize: 14,
      lineHeight: 20,
      color: c.muted,
      marginVertical: spacing.xs,
    },
    notches: { flexDirection: 'row', gap: spacing.xs },
    notch: {
      flex: 1,
      minHeight: 44,
      borderWidth: 2,
      borderColor: c.ink,
      borderRadius: radius.round,
      alignItems: 'center',
      justifyContent: 'center',
    },
    chosen: { backgroundColor: c.stamp, borderColor: c.stamp },
    notchText: { fontFamily: fonts.body, fontSize: 14, color: c.ink },
    chosenText: { fontFamily: fonts.bodyBold, color: c.onStamp },
  });
