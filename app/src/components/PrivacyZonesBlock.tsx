import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { PrivacyZone } from '@/db/privacyZones';
import type { GeoPoint } from '@/db/types';
import { t } from '@/lib/i18n/t';
import { fonts, spacing, type ThemeColors } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

import { Button } from './Button';
import { CheckRow } from './CheckRow';

interface PrivacyZonesBlockProps {
  zones: readonly PrivacyZone[];
  here: GeoPoint | null;
  nothingToHide: boolean;
  onHideHere: (here: GeoPoint) => void;
  onRemove: (id: number) => void;
  onNothingToHide: (value: boolean) => void;
}

// The private zones, kept on the phone. Their names never leave it, and are not even shown here.
export function PrivacyZonesBlock(props: PrivacyZonesBlockProps) {
  const { zones, here, nothingToHide, onHideHere, onRemove, onNothingToHide } = props;
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  return (
    <View style={styles.block}>
      <Text style={styles.title}>{t('tripShare.zonesTitle')}</Text>
      <Text style={styles.hint}>{t('tripShare.zonesHint')}</Text>
      {zones.map((zone) => (
        <View key={zone.id} style={styles.row}>
          <Text style={styles.text}>{t('tripShare.zone', { size: zone.radiusMeters })}</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => onRemove(zone.id)}
            style={styles.link}
          >
            <Text style={styles.linkLabel}>{t('tripShare.zoneDelete')}</Text>
          </Pressable>
        </View>
      ))}
      {here && (
        <Button
          label={t('tripShare.hideHere')}
          onPress={() => onHideHere(here)}
          variant="secondary"
        />
      )}
      {zones.length === 0 && (
        <CheckRow
          label={t('tripShare.noZone')}
          checked={nothingToHide}
          onPress={() => onNothingToHide(!nothingToHide)}
        />
      )}
    </View>
  );
}

const createStyles = (c: ThemeColors) =>
  StyleSheet.create({
    block: { gap: spacing.sm },
    title: { fontFamily: fonts.bodyBold, fontSize: 16, lineHeight: 22, color: c.ink },
    hint: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: c.muted },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      minHeight: 44,
    },
    text: { fontFamily: fonts.body, fontSize: 16, lineHeight: 22, color: c.ink },
    link: { minHeight: 44, justifyContent: 'center', paddingHorizontal: spacing.sm },
    linkLabel: {
      fontFamily: fonts.bodyBold,
      fontSize: 14,
      color: c.ink,
      textDecorationLine: 'underline',
    },
  });
