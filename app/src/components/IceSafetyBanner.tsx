import type { IceTrackStatus } from '@discover/shared';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import { t } from '@/lib/i18n/t';
import { fonts, radius, spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

// Only rendered when the City of Helsinki officially marks at least one ice track as open (< 18 h).
export function IceSafetyBanner({ tracks }: { tracks: readonly IceTrackStatus[] }) {
  const { colors, nordic } = useTheme();
  if (tracks.length === 0) return null;
  const first = tracks[0]!;
  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.paperWhite,
          borderColor: colors.stamp,
          borderRadius: nordic ? radius.md : radius.card,
        },
      ]}
    >
      <Text style={[styles.kicker, { color: colors.stamp }]}>
        {`❄️ ${t('ice.openBadge').toUpperCase()}`}
      </Text>
      <Text style={[styles.title, { color: colors.ink }]}>
        {`${t('ice.title')} : ${tracks.map((track) => track.name).join(', ')}`}
      </Text>
      <Text style={[styles.note, { color: colors.ink }]}>{t('ice.safetyNote')}</Text>
      <Pressable
        accessibilityRole="link"
        onPress={() => Linking.openURL(first.url).catch(console.warn)}
        style={styles.linkBtn}
      >
        <Text style={[styles.link, { color: colors.postalText }]}>ulkoliikunta.fi ↗</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 2,
    padding: spacing.md,
    gap: spacing.xs,
  },
  kicker: { fontFamily: fonts.stamp, fontSize: 11, letterSpacing: 1.4 },
  title: { fontFamily: fonts.bodyBold, fontSize: 14, lineHeight: 20 },
  note: { fontFamily: fonts.body, fontSize: 13, lineHeight: 19 },
  linkBtn: { minHeight: 32, justifyContent: 'center' },
  link: { fontFamily: fonts.bodyBold, fontSize: 13 },
});
