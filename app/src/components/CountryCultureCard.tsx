import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { COUNTRY_CULTURE } from '@/features/city/countryCulture';
import type { CountryId } from '@/features/city/destinations';
import { currentLanguage } from '@/lib/i18n/language';
import { fonts, radius, spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

// Collapsible card showing practical cultural habits & tips for the active country.
export function CountryCultureCard({ countryId }: { countryId: CountryId }) {
  const { colors, nordic } = useTheme();
  const [open, setOpen] = useState(false);
  const lang = currentLanguage();
  const pick = (text: { fr: string; en: string; fi: string }) =>
    lang === 'fr' ? text.fr : lang === 'fi' ? text.fi : text.en;
  const culture = COUNTRY_CULTURE[countryId];

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.paperLight,
          borderRadius: nordic ? radius.md : radius.card,
          borderColor: colors.kraft,
        },
      ]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen((v) => !v)}
        style={styles.header}
      >
        <Text style={[styles.title, { color: colors.ink }]}>{pick(culture.headline)}</Text>
        <Text style={[styles.chevron, { color: colors.stamp }]}>{open ? '−' : '+'}</Text>
      </Pressable>
      {open && (
        <View style={styles.list}>
          {culture.tips.map((tip) => (
            <View key={tip.id} style={[styles.tip, { borderTopColor: colors.kraft }]}>
              <Text style={[styles.tipTitle, { color: colors.postalText }]}>{pick(tip.title)}</Text>
              <Text style={[styles.tipText, { color: colors.ink }]}>{pick(tip.text)}</Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1.5,
    padding: spacing.md,
    gap: spacing.xs,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 44,
    gap: spacing.sm,
  },
  title: { flex: 1, fontFamily: fonts.bodyBold, fontSize: 15, lineHeight: 20 },
  chevron: { fontFamily: fonts.bodyBold, fontSize: 22, paddingHorizontal: spacing.xs },
  list: { gap: spacing.sm },
  tip: { borderTopWidth: 1, paddingTop: spacing.xs, gap: 2 },
  tipTitle: { fontFamily: fonts.bodyBold, fontSize: 13 },
  tipText: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20 },
});
