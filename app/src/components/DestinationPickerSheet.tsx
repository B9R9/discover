import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { COUNTRIES, destinationsByCountry, type Destination } from '@/features/city/destinations';
import type { CityId } from '@/features/city/cities';
import { currentLanguage } from '@/lib/i18n/language';
import { t } from '@/lib/i18n/t';
import { fonts, radius, spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

import { RoundButton } from './RoundButton';
import { Screen } from './Screen';

interface DestinationPickerSheetProps {
  visible: boolean;
  selectedId: string;
  onSelect: (cityId: CityId) => void;
  onClose: () => void;
}

// Hierarchical Country -> Autonomous Cities / Art Villages selector shared by Map and Settings.
export function DestinationPickerSheet({
  visible,
  selectedId,
  onSelect,
  onClose,
}: DestinationPickerSheetProps) {
  const { colors, nordic } = useTheme();
  const lang = currentLanguage();
  const countryName = (c: (typeof COUNTRIES)[number]) =>
    lang === 'fr' ? c.name.fr : lang === 'fi' ? c.name.fi : lang === 'sv' ? c.name.sv : c.name.en;
  const taglineOf = (d: Destination) =>
    lang === 'fr' ? d.tagline.fr : lang === 'fi' ? d.tagline.fi : d.tagline.en;

  const renderRow = (dest: Destination) => {
    const selected = dest.id === selectedId;
    const enabled = Boolean(dest.bundled);
    return (
      <Pressable
        key={dest.id}
        accessibilityRole="button"
        accessibilityState={{ selected, disabled: !enabled }}
        disabled={!enabled}
        onPress={() => {
          if (enabled) {
            onSelect(dest.id as CityId);
            onClose();
          }
        }}
        style={[
          styles.row,
          {
            backgroundColor: selected ? colors.ink : colors.paperLight,
            borderColor: colors.kraft,
            borderRadius: nordic ? radius.md : radius.card,
            opacity: enabled ? 1 : 0.6,
          },
        ]}
      >
        <View style={styles.rowBody}>
          <Text style={[styles.name, { color: selected ? colors.paper : colors.ink }]}>
            {dest.kind === 'art_village' ? `🎨 ${dest.name}` : dest.name}
          </Text>
          <Text style={[styles.tagline, { color: selected ? colors.paper : colors.muted }]}>
            {taglineOf(dest)}
          </Text>
        </View>
        {!enabled && (
          <Text style={[styles.soonBadge, { color: colors.postalText }]}>{t('settings.soon')}</Text>
        )}
      </Pressable>
    );
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <Screen>
        <View style={styles.header}>
          <RoundButton glyph="‹" label={t('subpage.back')} onPress={onClose} />
          <Text accessibilityRole="header" style={[styles.title, { color: colors.ink }]}>
            {t('destinations.title')}
          </Text>
        </View>
        <ScrollView contentContainerStyle={styles.scroll}>
          {COUNTRIES.map((country) => {
            const { cities, artVillages } = destinationsByCountry(country.id);
            return (
              <View key={country.id} style={styles.group}>
                <Text style={[styles.countryHeader, { color: colors.stamp }]}>
                  {`${country.flag} ${countryName(country).toUpperCase()}`}
                </Text>
                {cities.map(renderRow)}
                {artVillages.length > 0 && (
                  <View style={styles.subGroup}>
                    <Text style={[styles.subLabel, { color: colors.postalText }]}>
                      {t('destinations.artVillages').toUpperCase()}
                    </Text>
                    {artVillages.map(renderRow)}
                  </View>
                )}
              </View>
            );
          })}
        </ScrollView>
      </Screen>
    </Modal>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  title: { fontFamily: fonts.title, fontSize: 28 },
  scroll: { gap: spacing.lg, paddingBottom: spacing.xxxl },
  group: { gap: spacing.sm },
  subGroup: { gap: spacing.sm, marginTop: spacing.xs },
  countryHeader: { fontFamily: fonts.stamp, fontSize: 13, letterSpacing: 1.5 },
  subLabel: { fontFamily: fonts.stamp, fontSize: 11, letterSpacing: 1.4 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 54,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderWidth: 1.5,
    gap: spacing.sm,
  },
  rowBody: { flex: 1, gap: 2 },
  name: { fontFamily: fonts.bodyBold, fontSize: 16 },
  tagline: { fontFamily: fonts.body, fontSize: 13 },
  soonBadge: { fontFamily: fonts.stamp, fontSize: 11, textTransform: 'uppercase' },
});
