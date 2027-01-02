import type { DetourEvent } from '@discover/shared';
import { useMemo, useState } from 'react';
import { Image, Linking, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useCity } from '@/features/city/useCity';
import { guideText } from '@/features/places/guideText';
import { sharePlace } from '@/features/places/sharePlace';
import { GUIDE_CATEGORIES } from '@/features/places/useGuidePlaces';
import { usePoiAudio } from '@/features/places/usePoiAudio';
import { isTranslationKey, t } from '@/lib/i18n/t';
import { fonts, radius, spacing, type ThemeColors } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

import { Button } from './Button';
import { PlaceEvents } from './PlaceEvents';
import { RoundButton } from './RoundButton';
import { Screen } from './Screen';
import { Tape } from './Tape';

interface PlacePageModalProps {
  placeId: string | null;
  events: readonly DetourEvent[] | null;
  onClose: () => void;
  onRoute?: (() => void) | null;
}

function categoryIcon(category: string): string {
  return GUIDE_CATEGORIES.find((c) => c.key === category)?.icon ?? '📍';
}

function categoryLabel(category: string): string {
  const key = `bubble.category.${category}`;
  return isTranslationKey(key) ? t(key) : category;
}

// Full-screen notebook page of a POI: photo on top, practical info, audio, share, long description,
// unusual & classic history (for historical places), on-site tips, and today's events.
export function PlacePageModal({ placeId, events, onClose, onRoute = null }: PlacePageModalProps) {
  const city = useCity();
  const { colors, nordic } = useTheme();
  const styles = useMemo(() => createStyles(colors, nordic), [colors, nordic]);
  const details = useMemo(() => (placeId ? guideText(placeId) : null), [placeId]);
  const [failedPhotoUrl, setFailedPhotoUrl] = useState<string | null>(null);
  const { playing, toggle, stop } = usePoiAudio(details);

  const handleClose = () => {
    stop();
    onClose();
  };

  if (!details) return null;

  const hasPhoto = Boolean(details.photoUrl) && failedPhotoUrl !== details.photoUrl;
  const icon = categoryIcon(details.category);

  return (
    <Modal visible animationType="slide" onRequestClose={handleClose}>
      <Screen>
        <View style={styles.topBar}>
          <RoundButton glyph="‹" label={t('subpage.back')} onPress={handleClose} />
          <Text style={styles.kicker}>{categoryLabel(details.category).toUpperCase()}</Text>
          <RoundButton
            glyph="↗"
            label={t('place.share')}
            onPress={() => {
              sharePlace(details).catch(console.warn);
            }}
          />
        </View>

        <ScrollView contentContainerStyle={styles.scroll}>
          {/* 1. Photo at the top (Polaroid / card frame) */}
          <View style={styles.photoCard}>
            {!nordic && <Tape tilt={2} />}
            {hasPhoto ? (
              <Image
                source={{ uri: details.photoUrl! }}
                accessibilityIgnoresInvertColors
                onError={() => setFailedPhotoUrl(details.photoUrl)}
                style={styles.photo}
                resizeMode="cover"
              />
            ) : (
              <View style={styles.photoFallback} accessibilityElementsHidden>
                <Text style={styles.fallbackEmoji}>{icon}</Text>
                <Text style={styles.fallbackCaption}>{details.name}</Text>
              </View>
            )}
            <Text style={styles.polaroidCaption}>{details.address}</Text>
            {hasPhoto && details.photoCredit ? (
              <Text style={styles.photoCredit}>© {details.photoCredit}</Text>
            ) : null}
          </View>

          {/* 2. Info & quick actions */}
          <View style={styles.infoBlock}>
            <Text accessibilityRole="header" style={styles.title}>
              {details.name}
            </Text>
            <Text style={styles.hook}>{details.description}</Text>

            <Button label={t(playing ? 'place.audioStop' : 'place.audioPlay')} onPress={toggle} />

            <View style={styles.actionRow}>
              {onRoute && (
                <View style={styles.actionCell}>
                  <Button
                    variant="secondary"
                    label={t('bubble.route')}
                    onPress={() => {
                      handleClose();
                      onRoute();
                    }}
                  />
                </View>
              )}
              {details.url !== '' && (
                <View style={styles.actionCell}>
                  <Button
                    variant="secondary"
                    label={t('place.website')}
                    onPress={() => Linking.openURL(details.url).catch(console.warn)}
                  />
                </View>
              )}
              <View style={styles.actionCell}>
                <Button
                  variant="secondary"
                  label={t('place.share')}
                  onPress={() => {
                    sharePlace(details).catch(console.warn);
                  }}
                />
              </View>
            </View>
          </View>

          {/* 3. Long description */}
          <View style={styles.sectionCard}>
            <Text style={styles.sectionKicker}>{t('place.storyTitle').toUpperCase()}</Text>
            <Text style={styles.bodyText}>{details.longDescription}</Text>
          </View>

          {/* 4. Historical sections: unusual story + classic history */}
          {details.history && (
            <>
              <View style={styles.sectionCard}>
                <Text style={styles.unusualKicker}>{t('place.unusualTitle').toUpperCase()}</Text>
                <Text style={styles.bodyText}>{details.history.unusual}</Text>
              </View>
              <View style={styles.sectionCard}>
                <Text style={styles.sectionKicker}>{t('place.classicTitle').toUpperCase()}</Text>
                <Text style={styles.bodyText}>{details.history.classic}</Text>
              </View>
            </>
          )}

          {/* 5. Practical insider tips */}
          {details.tips && (
            <View style={styles.tipCard}>
              <Text style={styles.tipTitle}>{t('place.tipsTitle')}</Text>
              <Text style={styles.bodyText}>{details.tips}</Text>
            </View>
          )}

          {/* 6. Active events or feasts here today */}
          <Pressable style={styles.eventsWrap}>
            <PlaceEvents placeId={details.id} events={events} timeZone={city.timeZone} />
          </Pressable>
        </ScrollView>
      </Screen>
    </Modal>
  );
}

const createStyles = (c: ThemeColors, nordic: boolean) =>
  StyleSheet.create({
    topBar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: spacing.sm,
    },
    kicker: {
      fontFamily: nordic ? fonts.bodyBold : fonts.stamp,
      fontSize: 12,
      letterSpacing: 1.6,
      color: c.postalText,
    },
    scroll: {
      gap: spacing.lg,
      paddingBottom: spacing.xxxl,
    },
    photoCard: {
      backgroundColor: c.paperWhite,
      padding: spacing.md,
      borderRadius: nordic ? radius.md : radius.card,
      borderWidth: 1,
      borderColor: c.kraft,
      gap: spacing.xs,
      shadowColor: c.tabBar,
      shadowOpacity: 0.2,
      shadowRadius: 8,
      shadowOffset: { width: 0, height: 3 },
      elevation: 4,
    },
    photo: {
      width: '100%',
      height: 210,
      borderRadius: radius.card,
      backgroundColor: c.kraft,
    },
    photoFallback: {
      width: '100%',
      height: 170,
      borderRadius: radius.card,
      backgroundColor: c.paperLight,
      borderWidth: 1,
      borderColor: c.kraft,
      alignItems: 'center',
      justifyContent: 'center',
      gap: spacing.xs,
      padding: spacing.md,
    },
    fallbackEmoji: { fontSize: 44 },
    fallbackCaption: {
      fontFamily: fonts.title,
      fontSize: 20,
      color: c.ink,
      textAlign: 'center',
    },
    polaroidCaption: {
      fontFamily: fonts.hand,
      fontSize: 21,
      lineHeight: 25,
      color: c.ink,
      marginTop: 2,
    },
    photoCredit: {
      fontFamily: fonts.body,
      fontSize: 11,
      lineHeight: 15,
      color: c.muted,
    },
    infoBlock: {
      gap: spacing.sm,
    },
    title: {
      fontFamily: fonts.title,
      fontSize: 32,
      lineHeight: 36,
      color: c.ink,
    },
    hook: {
      fontFamily: fonts.bodyMedium,
      fontSize: 16,
      lineHeight: 23,
      color: c.ink,
    },
    actionRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: spacing.sm,
    },
    actionCell: {
      flexGrow: 1,
      minWidth: 110,
    },
    sectionCard: {
      backgroundColor: c.paperLight,
      padding: spacing.lg,
      borderRadius: nordic ? radius.md : radius.card,
      gap: spacing.sm,
    },
    sectionKicker: {
      fontFamily: nordic ? fonts.bodyBold : fonts.stamp,
      fontSize: 12,
      letterSpacing: 1.5,
      color: c.postalText,
    },
    unusualKicker: {
      fontFamily: nordic ? fonts.bodyBold : fonts.stamp,
      fontSize: 12,
      letterSpacing: 1.5,
      color: c.stamp,
    },
    tipCard: {
      backgroundColor: c.paperWhite,
      padding: spacing.lg,
      borderRadius: nordic ? radius.md : radius.card,
      borderWidth: 1.5,
      borderColor: c.ink,
      gap: spacing.xs,
    },
    tipTitle: {
      fontFamily: fonts.hand,
      fontSize: 24,
      lineHeight: 28,
      color: c.ink,
    },
    bodyText: {
      fontFamily: fonts.body,
      fontSize: 15,
      lineHeight: 23,
      color: c.ink,
    },
    eventsWrap: {
      gap: spacing.xs,
    },
  });
