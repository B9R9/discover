import { Pressable, StyleSheet, Text } from 'react-native';

import { fonts, radius, spacing, type ThemeColors } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

interface ButtonProps {
  onDark?: boolean;
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger';
}

export function Button({ label, onPress, onDark, variant = 'primary' }: ButtonProps) {
  const { colors, nordic } = useTheme();
  const look = lookOf(
    variant,
    onDark ? { ...colors, stamp: colors.lantern, onStamp: colors.tabBar, ink: colors.onTabBar } : colors,
  );
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.base, nordic && styles.soft, look.box, pressed && styles.pressed]}
    >
      <Text style={[styles.label, nordic && styles.modern, { color: look.text }]}>
        {nordic ? label : label.toUpperCase()}
      </Text>
    </Pressable>
  );
}

function lookOf(variant: NonNullable<ButtonProps['variant']>, c: ThemeColors) {
  switch (variant) {
    case 'primary':
      return { box: { backgroundColor: c.stamp }, text: c.onStamp };
    case 'danger':
      return { box: { borderWidth: 2, borderColor: c.stamp }, text: c.stamp };
    case 'secondary':
      return { box: { borderWidth: 2, borderColor: c.ink }, text: c.ink };
  }
}

const styles = StyleSheet.create({
  base: {
    height: 52,
    borderRadius: radius.card,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  soft: { borderRadius: radius.photo, minHeight: 52, height: 'auto', paddingVertical: spacing.sm },
  modern: { fontFamily: fonts.bodyBold, letterSpacing: 0, textAlign: 'center' },
  pressed: { opacity: 0.8 },
  label: { fontFamily: fonts.stamp, fontSize: 15, lineHeight: 20, letterSpacing: 1.8 },
});
