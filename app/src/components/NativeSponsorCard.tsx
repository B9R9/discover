import type { NativeSponsor } from '@discover/shared';
import { useMemo } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import { t } from '@/lib/i18n/t';
import { fonts, radius, spacing, type ThemeColors } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

interface NativeSponsorCardProps {
  sponsor: NativeSponsor;
  visible: boolean;
}

// Editorial local sponsored card. Never interrupts audio, never pops up, never sends GPS or user IDs.
// Automatically disappears whenever visible is false (e.g. after any commercial purchase).
export function NativeSponsorCard({ sponsor, visible }: NativeSponsorCardProps) {
  const { colors, nordic } = useTheme();
  const styles = useMemo(() => createStyles(colors, nordic), [colors, nordic]);

  if (!visible) return null;

  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`${sponsor.badge}: ${sponsor.title}`}
      onPress={() => {
        Linking.openURL(sponsor.url).catch(console.warn);
      }}
      style={styles.card}
    >
      <View style={styles.topRow}>
        <Text style={styles.badge}>{t('monetization.sponsored').toUpperCase()}</Text>
      </View>
      <Text style={styles.title}>{sponsor.title}</Text>
      <Text style={styles.subtitle}>{sponsor.subtitle}</Text>
      <Text style={styles.cta}>{`${sponsor.ctaLabel} ↗`}</Text>
    </Pressable>
  );
}

const createStyles = (c: ThemeColors, nordic: boolean) =>
  StyleSheet.create({
    card: {
      backgroundColor: c.paperLight,
      borderColor: c.kraft,
      borderWidth: 1,
      borderRadius: nordic ? radius.md : radius.card,
      padding: spacing.md,
      gap: 4,
    },
    topRow: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    badge: {
      fontFamily: fonts.stamp,
      fontSize: 10,
      letterSpacing: 1.4,
      color: c.muted,
    },
    title: {
      fontFamily: fonts.bodyBold,
      fontSize: 15,
      color: c.ink,
    },
    subtitle: {
      fontFamily: fonts.body,
      fontSize: 13,
      lineHeight: 18,
      color: c.muted,
    },
    cta: {
      fontFamily: fonts.bodyBold,
      fontSize: 13,
      color: c.stamp,
      marginTop: 2,
    },
  });
