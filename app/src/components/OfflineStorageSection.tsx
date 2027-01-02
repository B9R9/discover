import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';

import {
  deleteCityMedia,
  formatMegabytes,
  getCityStorageBytes,
} from '@/features/audioWalk/mediaCache';
import { CITIES, CITY_IDS, type CityId } from '@/features/city/cities';
import { readCachedCityPack } from '@/features/city/cityPackSync';
import { deleteCityPack, downloadCityPack } from '@/features/city/cityPackStorage';
import { t } from '@/lib/i18n/t';
import { fonts, spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

import { Button } from './Button';

// Downloads and deletes city packs locally; audio cleanup stays a separate action.
export function OfflineStorageSection() {
  const { colors } = useTheme();
  const db = useSQLiteContext();
  const [sizes, setSizes] = useState<Record<string, number>>({});
  const [downloaded, setDownloaded] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState<CityId | null>(null);
  const [error, setError] = useState<CityId | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all(
      CITY_IDS.map(async (id) => {
        const [bytes, pack] = await Promise.all([
          getCityStorageBytes(id),
          readCachedCityPack(db, id),
        ]);
        return [id, { bytes, downloaded: pack !== null }] as const;
      }),
    )
      .then((entries) => {
        if (!active) return;
        const nextSizes: Record<string, number> = {};
        const nextDownloaded: Record<string, boolean> = {};
        for (const [id, value] of entries) {
          nextSizes[id] = value.bytes;
          nextDownloaded[id] = value.downloaded;
        }
        setSizes(nextSizes);
        setDownloaded(nextDownloaded);
      })
      .catch(console.warn);
    return () => {
      active = false;
    };
  }, [db]);

  async function download(id: CityId) {
    if (busy) return;
    if (!process.env.EXPO_PUBLIC_CITY_PACK_API_URL) {
      setError(id);
      return;
    }
    setBusy(id);
    setError(null);
    try {
      const result = await downloadCityPack(db, CITIES[id]);
      if (!result.pack) {
        setError(id);
        return;
      }
      setDownloaded((previous) => ({ ...previous, [id]: true }));
    } catch {
      setError(id);
    } finally {
      setBusy(null);
    }
  }

  async function remove(id: CityId) {
    if (busy) return;
    setBusy(id);
    setError(null);
    try {
      await deleteCityPack(db, id);
      setDownloaded((previous) => ({ ...previous, [id]: false }));
    } catch {
      setError(id);
    } finally {
      setBusy(null);
    }
  }

  function confirmDelete(id: CityId) {
    Alert.alert(t('offline.deleteTitle', { city: CITIES[id].name }), t('offline.deleteBody'), [
      { text: t('personal.cancel'), style: 'cancel' },
      {
        text: t('offline.delete'),
        style: 'destructive',
        onPress: () => {
          void remove(id);
        },
      },
    ]);
  }

  async function clearAudio(id: CityId) {
    await deleteCityMedia(id);
    setSizes((previous) => ({ ...previous, [id]: 0 }));
  }

  return (
    <View style={styles.container}>
      <Text style={[styles.hint, { color: colors.muted }]}>{t('offline.hint')}</Text>
      {CITY_IDS.map((id) => {
        const bytes = sizes[id] ?? 0;
        const isDownloaded = downloaded[id] ?? false;
        return (
          <View key={id} style={[styles.row, { borderTopColor: colors.muted }]}>
            <View style={styles.info}>
              <Text style={[styles.city, { color: colors.ink }]}>{CITIES[id].name}</Text>
              <Text style={[styles.size, { color: colors.muted }]}>
                {isDownloaded ? t('offline.downloaded') : t('offline.notDownloaded')}
              </Text>
              <Text style={[styles.size, { color: colors.muted }]}>{formatMegabytes(bytes)}</Text>
            </View>
            <View style={styles.actions}>
              <Button
                variant={isDownloaded ? 'secondary' : 'primary'}
                label={busy === id ? t('offline.loading') : t('offline.download')}
                onPress={() => {
                  void download(id);
                }}
              />
              {isDownloaded && (
                <Button
                  variant="danger"
                  label={t('offline.delete')}
                  onPress={() => confirmDelete(id)}
                />
              )}
              {bytes > 0 && (
                <Button
                  variant="secondary"
                  label={t('offline.clear')}
                  onPress={() => {
                    void clearAudio(id).catch(() => setError(id));
                  }}
                />
              )}
            </View>
          </View>
        );
      })}
      {error && <Text style={[styles.error, { color: colors.stamp }]}>{t('offline.error')}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.sm, marginTop: spacing.xs },
  hint: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18 },
  row: {
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth * 2,
  },
  info: { gap: 2 },
  city: { fontFamily: fonts.stamp, fontSize: 15 },
  size: { fontFamily: fonts.body, fontSize: 13 },
  actions: { gap: spacing.sm },
  error: { fontFamily: fonts.body, fontSize: 13, marginTop: spacing.sm },
});
