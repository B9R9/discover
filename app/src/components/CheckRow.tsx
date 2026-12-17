import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { fonts, radius, spacing, type ThemeColors } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

interface CheckRowProps {
  label: string;
  hint?: string;
  checked: boolean;
  onPress: () => void;
}

// A ticked box, not color alone: the check mark says it is on.
export function CheckRow({ label, hint, checked, onPress }: CheckRowProps) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      accessibilityLabel={hint ? `${label}, ${hint}` : label}
      onPress={onPress}
      style={styles.row}
    >
      <View style={[styles.box, checked && styles.checked]}>
        {checked && <Text style={styles.tick}>✓</Text>}
      </View>
      <View style={styles.texts}>
        <Text style={styles.label} numberOfLines={1}>
          {label}
        </Text>
        {hint && <Text style={styles.hint}>{hint}</Text>}
      </View>
    </Pressable>
  );
}

const createStyles = (c: ThemeColors) =>
  StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 48 },
    box: {
      width: 24,
      height: 24,
      borderWidth: 2,
      borderColor: c.ink,
      borderRadius: radius.sm,
      alignItems: 'center',
      justifyContent: 'center',
    },
    checked: { backgroundColor: c.stamp, borderColor: c.stamp },
    tick: { fontFamily: fonts.bodyBold, fontSize: 14, color: c.onStamp },
    texts: { flex: 1 },
    label: { fontFamily: fonts.body, fontSize: 16, lineHeight: 22, color: c.ink },
    hint: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: c.muted },
  });
