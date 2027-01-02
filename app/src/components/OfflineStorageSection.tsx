import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import {
  deleteCityMedia,
  formatMegabytes,
  getCityStorageBytes,
} from '@/features/audioWalk/mediaCache';
import { CITIES, CITY_IDS } from '@/features/city/cities';
import { t } from '@/lib/i18n/t';
import { fonts, spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

import { Button } from './Button';

// Shows cached offline media size per city in Settings and lets the user reclaim storage in one tap.
export function OfflineStorageSection() {
  const { colors } = useTheme();
  const [sizes, setSizes] = useState<Record<string, number>>({});

  useEffect(() => {
    let active = true;
    Promise.all(CITY_IDS.map(async (id) => [id, await getCityStorageBytes(id)] as const))
      .then((pairs) => {
        if (!active) return;
        setSizes(Object.fromEntries(pairs));
      })
      .catch(console.warn);
    return () => {
      active = false;
    };
  }, []);

  const clearCity = async (id: string) => {
    await deleteCityMedia(id);
    setSizes((prev) => ({ ...prev, [id]: 0 }));
  };

  return (
    <View style={styles.container}>
      <Text style={[styles.hint, { color: colors.muted }]}>{t('offline.hint')}</Text>
      {CITY_IDS.map((id) => {
        const bytes = sizes[id] ?? 0;
        return (
          <View key={id} style={[styles.row, { borderTopColor: colors.muted }]}>
            <View style={styles.info}>
              <Text style={[styles.city, { color: colors.ink }]}>{CITIES[id].name}</Text>
              <Text style={[styles.size, { color: colors.muted }]}>{formatMegabytes(bytes)}</Text>
            </View>
            {bytes > 0 && (
              <Button
                variant="secondary"
                label={t('offline.clear')}
                onPress={() => {
                  clearCity(id).catch(console.warn);
                }}
              />
            )}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.sm, marginTop: spacing.xs },
  hint: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    minHeight: 52,
    paddingVertical: spacing.xs,
    borderTopWidth: StyleSheet.hairlineWidth * 2,
  },
  info: { flex: 1, gap: 2 },
  city: { fontFamily: fonts.stamp, fontSize: 15 },
  size: { fontFamily: fonts.body, fontSize: 13 },
});
