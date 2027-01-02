import { useMemo } from 'react';
import { Modal, ScrollView, StyleSheet, Text, View } from 'react-native';

import { COUNTRIES, findDestination } from '@/features/city/destinations';
import {
  cityProductId,
  countryProductId,
  DEFAULT_OFFER_PRICES,
  MULTI_AUDIO_SKU,
  walksProductId,
} from '@/features/purchases/catalog';
import { currentLanguage } from '@/lib/i18n/language';
import { t } from '@/lib/i18n/t';
import { fonts, radius, spacing, type ThemeColors } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

import { Button } from './Button';
import { RoundButton } from './RoundButton';
import { Screen } from './Screen';

export type UnlockReason = 'walks' | 'multi_audio' | 'city';

interface UnlockDestinationSheetProps {
  visible: boolean;
  cityId: string;
  reason?: UnlockReason;
  onBuy: (productId: string) => void;
  onRestore: () => void;
  onPreviewAudio?: () => void;
  onClose: () => void;
}

// Freemium unlock sheet comparing the single autonomous city pack vs. the full country pack.
// Respects both Nordic and Notebook themes (light & dark) and includes Restore Purchases.
export function UnlockDestinationSheet({
  visible,
  cityId,
  reason = 'city',
  onBuy,
  onRestore,
  onPreviewAudio,
  onClose,
}: UnlockDestinationSheetProps) {
  const { colors, nordic } = useTheme();
  const styles = useMemo(() => createStyles(colors, nordic), [colors, nordic]);
  const lang = currentLanguage();

  const dest = findDestination(cityId);
  const country = COUNTRIES.find((c) => c.id === dest?.countryId);
  const cityName = dest?.name ?? cityId;
  const countryLabel = country
    ? lang === 'fr'
      ? country.name.fr
      : lang === 'fi'
        ? country.name.fi
        : lang === 'sv'
          ? country.name.sv
          : country.name.en
    : '';

  const citySku = cityProductId(cityId);
  const countrySku = country ? countryProductId(country.id) : null;
  const addonSku = reason === 'walks' ? walksProductId(cityId) : MULTI_AUDIO_SKU;

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <Screen>
        <View style={styles.header}>
          <RoundButton glyph="‹" label={t('subpage.back')} onPress={onClose} />
          <Text accessibilityRole="header" style={styles.title}>
            {t('monetization.title')}
          </Text>
        </View>

        <ScrollView contentContainerStyle={styles.scroll}>
          <Text style={styles.subtitle}>
            {reason === 'multi_audio'
              ? t('monetization.subtitleAudio', { city: cityName })
              : reason === 'walks'
                ? t('monetization.subtitleWalks', { city: cityName })
                : t('monetization.subtitleCity', { city: cityName })}
          </Text>

          {country && countrySku && (
            <View style={[styles.card, styles.featuredCard]}>
              <Text style={styles.badge}>{t('monetization.bestValue').toUpperCase()}</Text>
              <Text style={styles.cardTitle}>
                {`${country.flag} ${t('monetization.countryPack', { country: countryLabel })}`}
              </Text>
              <Text style={styles.cardBody}>{t('monetization.countryPackDesc')}</Text>
              <Button
                label={t('monetization.buyPrice', { price: DEFAULT_OFFER_PRICES.country })}
                onPress={() => onBuy(countrySku)}
              />
            </View>
          )}

          <View style={styles.card}>
            <Text style={styles.cardTitle}>{t('monetization.cityPack', { city: cityName })}</Text>
            <Text style={styles.cardBody}>{t('monetization.cityPackDesc')}</Text>
            <Button
              variant="secondary"
              label={t('monetization.buyPrice', { price: DEFAULT_OFFER_PRICES.city })}
              onPress={() => onBuy(citySku)}
            />
          </View>

          {reason !== 'city' && (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>
                {t(reason === 'walks' ? 'monetization.walksPack' : 'monetization.audioPack')}
              </Text>
              <Text style={styles.cardBody}>
                {t(
                  reason === 'walks' ? 'monetization.walksPackDesc' : 'monetization.audioPackDesc',
                )}
              </Text>
              <Button
                variant="secondary"
                label={t('monetization.buyPrice', {
                  price:
                    reason === 'walks'
                      ? DEFAULT_OFFER_PRICES.walks
                      : DEFAULT_OFFER_PRICES.multiAudio,
                })}
                onPress={() => onBuy(addonSku)}
              />
            </View>
          )}

          {onPreviewAudio && (
            <Button
              variant="secondary"
              label={t('monetization.previewAudio')}
              onPress={onPreviewAudio}
            />
          )}

          <View style={styles.footer}>
            <Text style={styles.note}>{t('monetization.adFreeNote')}</Text>
            <Button variant="secondary" label={t('monetization.restore')} onPress={onRestore} />
          </View>
        </ScrollView>
      </Screen>
    </Modal>
  );
}

const createStyles = (c: ThemeColors, nordic: boolean) =>
  StyleSheet.create({
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
      marginBottom: spacing.md,
    },
    title: {
      fontFamily: fonts.title,
      fontSize: 28,
      color: c.ink,
      flex: 1,
    },
    scroll: {
      gap: spacing.lg,
      paddingBottom: spacing.xxxl,
    },
    subtitle: {
      fontFamily: fonts.body,
      fontSize: 15,
      lineHeight: 22,
      color: c.ink,
    },
    card: {
      backgroundColor: c.paperLight,
      borderColor: c.kraft,
      borderWidth: 1.5,
      borderRadius: nordic ? radius.md : radius.card,
      padding: spacing.lg,
      gap: spacing.sm,
    },
    featuredCard: {
      backgroundColor: c.paperWhite,
      borderColor: c.ink,
      borderWidth: 2,
    },
    badge: {
      fontFamily: fonts.stamp,
      fontSize: 11,
      letterSpacing: 1.4,
      color: c.stamp,
    },
    cardTitle: {
      fontFamily: fonts.title,
      fontSize: 22,
      color: c.ink,
    },
    cardBody: {
      fontFamily: fonts.body,
      fontSize: 14,
      lineHeight: 20,
      color: c.muted,
    },
    footer: {
      gap: spacing.sm,
      marginTop: spacing.xs,
    },
    note: {
      fontFamily: fonts.body,
      fontSize: 13,
      lineHeight: 18,
      color: c.muted,
      textAlign: 'center',
    },
  });
