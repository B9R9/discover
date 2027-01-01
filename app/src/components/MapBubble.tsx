import { useMemo, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { t } from '@/lib/i18n/t';
import { fonts, radius, spacing, type ThemeColors } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

import { Tape } from './Tape';

interface MapBubbleProps {
  icon: string;
  kicker: string;
  title: string;
  stats?: string;
  text?: string;
  // Between the text and the buttons, such as the programme of a venue.
  details?: ReactNode;
  onClose: () => void;
  // The buttons, main action first.
  children: ReactNode;
}

// What the map says about the point just touched: a card of the notebook, taped above the tab bar.
export function MapBubble({
  icon,
  kicker,
  title,
  stats,
  text,
  details,
  onClose,
  children,
}: MapBubbleProps) {
  const { colors, nordic } = useTheme();
  const styles = useMemo(() => createStyles(colors, nordic), [colors, nordic]);
  return (
    <View style={styles.card}>
      {!nordic && <Tape tilt={-3} />}
      <View style={styles.header}>
        <View
          style={styles.disc}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          <Text style={styles.icon}>{icon}</Text>
        </View>
        <View style={styles.titles}>
          <Text style={styles.kicker}>{kicker.toUpperCase()}</Text>
          <Text style={styles.title} accessibilityRole="header">
            {title}
          </Text>
          {stats && <Text style={styles.stats}>{stats}</Text>}
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('sheet.close')}
          onPress={onClose}
          style={({ pressed }) => [styles.close, pressed && styles.pressed]}
        >
          <Text style={styles.closeMark}>✕</Text>
        </Pressable>
      </View>
      {text && <Text style={styles.text}>{text}</Text>}
      {details}
      <View style={styles.actions}>{children}</View>
    </View>
  );
}

const createStyles = (c: ThemeColors, nordic: boolean) =>
  StyleSheet.create({
    card: {
      position: 'absolute',
      left: spacing.md,
      right: spacing.md,
      bottom: spacing.lg,
      padding: spacing.lg,
      gap: spacing.md,
      backgroundColor: c.paperWhite,
      borderRadius: nordic ? radius.md : radius.card,
      // The ink turns pale in dark mode, a shadow must not.
      shadowColor: c.tabBar,
      shadowOpacity: 0.25,
      shadowRadius: 10,
      shadowOffset: { width: 0, height: 4 },
      elevation: 8,
    },
    header: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
    disc: {
      width: 44,
      height: 44,
      borderRadius: radius.round,
      borderWidth: 2,
      borderColor: c.stamp,
      backgroundColor: c.paperLight,
      alignItems: 'center',
      justifyContent: 'center',
    },
    icon: { fontSize: 20 },
    titles: { flex: 1, gap: spacing.xs },
    kicker: {
      fontFamily: nordic ? fonts.bodyBold : fonts.stamp,
      fontSize: 12,
      letterSpacing: 1.6,
      color: c.postalText,
    },
    title: { fontFamily: fonts.title, fontSize: 22, lineHeight: 26, color: c.ink },
    stats: { fontFamily: fonts.bodyMedium, fontSize: 14, lineHeight: 20, color: c.muted },
    text: { fontFamily: fonts.body, fontSize: 14, lineHeight: 21, color: c.ink },
    // Pulled into the corner so the 44 px target does not push the title away.
    close: {
      width: 44,
      height: 44,
      marginTop: -spacing.sm,
      marginRight: -spacing.sm,
      alignItems: 'center',
      justifyContent: 'center',
    },
    closeMark: { fontFamily: fonts.bodyBold, fontSize: 18, color: c.ink },
    pressed: { opacity: 0.6 },
    actions: { gap: spacing.sm },
  });
