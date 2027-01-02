import type { DetourEvent } from '@discover/shared';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useMemo, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import {
  listTastePreferences,
  removeTastePreference,
  setTastePreference,
  type TastePreference,
} from '@/db/tastePreferences';
import { recommendEvents } from '@/features/events/recommendEvents';
import {
  buildUserTasteProfile,
  TASTE_CHIPS,
  type TasteChipKey,
} from '@/features/events/tasteProfile';
import { FEATURES } from '@/features/flags/features';
import { t, type TranslationKey } from '@/lib/i18n/t';
import { fonts, radius, spacing, type ThemeColors } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

interface PersonalizedEventsSectionProps {
  events: readonly DetourEvent[];
  timeZone: string;
  favoritePlaceIds?: readonly string[];
  discoveredCategories?: readonly string[];
  // Commercial gate preview: when true, shows only the 1st recommendation + unlock hint.
  lockedPreview?: boolean;
}

const CHIP_LABEL_KEYS: Record<TasteChipKey, TranslationKey> = {
  exhibition: 'events.chip.exhibition',
  concert: 'events.chip.concert',
  free: 'events.chip.free',
  unusual: 'events.chip.unusual',
  outdoor: 'events.chip.outdoor',
};

// On-device "Picked for your detours" section. Zero visit history ever leaves the phone.
export function PersonalizedEventsSection({
  events,
  timeZone,
  favoritePlaceIds = [],
  discoveredCategories = [],
  lockedPreview = false,
}: PersonalizedEventsSectionProps) {
  const db = useSQLiteContext();
  const { colors, nordic } = useTheme();
  const styles = useMemo(() => createStyles(colors, nordic), [colors, nordic]);
  const [prefs, setPrefs] = useState<TastePreference[]>([]);

  useEffect(() => {
    let cancelled = false;
    listTastePreferences(db)
      .then((rows) => {
        if (!cancelled) setPrefs(rows);
      })
      .catch(console.warn);
    return () => {
      cancelled = true;
    };
  }, [db]);

  const reloadPrefs = async () => {
    setPrefs(await listTastePreferences(db));
  };

  const profile = useMemo(
    () =>
      buildUserTasteProfile({
        discoveredCategories,
        favoritePlaceIds,
        listenedWalkThemes: [],
        explicitPrefs: prefs,
      }),
    [discoveredCategories, favoritePlaceIds, prefs],
  );

  const recommendations = useMemo(
    () => recommendEvents(events, profile, new Date(), timeZone, { limit: 5, maxPerVenue: 2 }),
    [events, profile, timeZone],
  );

  if (!FEATURES.personalizedEvents || events.length === 0) return null;

  const shown = lockedPreview ? recommendations.slice(0, 1) : recommendations;

  const toggleChip = async (key: TasteChipKey) => {
    const active = prefs.some((p) => p.key === key && p.weight > 0);
    if (active) await removeTastePreference(db, key);
    else await setTastePreference(db, key, 1);
    await reloadPrefs();
  };

  const dismissEvent = async (eventId: string) => {
    await setTastePreference(db, `dismiss:${eventId}`, -1);
    await reloadPrefs();
  };

  return (
    <View style={styles.container}>
      <Text style={styles.kicker}>{t('events.forYouKicker').toUpperCase()}</Text>
      <Text style={styles.title}>{t('events.forYouTitle')}</Text>
      {profile.isColdStart && <Text style={styles.coldStart}>{t('events.coldStartHint')}</Text>}

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chips}
      >
        {TASTE_CHIPS.map((chip) => {
          const active = profile.preferredTags.has(chip);
          return (
            <Pressable
              key={chip}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              onPress={() => {
                toggleChip(chip).catch(console.warn);
              }}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? colors.ink : colors.paperLight,
                  borderColor: colors.ink,
                },
              ]}
            >
              <Text style={[styles.chipLabel, { color: active ? colors.paper : colors.ink }]}>
                {t(CHIP_LABEL_KEYS[chip])}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {shown.map(({ event, reasonKey }) => (
        <View key={event.id} style={styles.card}>
          <Text style={styles.reason}>{t(reasonKey).toUpperCase()}</Text>
          <Text style={styles.eventTitle}>{event.title}</Text>
          <Text style={styles.venue}>{event.placeName}</Text>
          <View style={styles.actions}>
            {event.url ? (
              <Pressable
                accessibilityRole="link"
                onPress={() => {
                  Linking.openURL(event.url!).catch(console.warn);
                }}
              >
                <Text style={styles.link}>{t('events.opensSite')}</Text>
              </Pressable>
            ) : null}
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                dismissEvent(event.id).catch(console.warn);
              }}
            >
              <Text style={styles.dismiss}>{t('events.notMyStyle')}</Text>
            </Pressable>
          </View>
        </View>
      ))}

      {lockedPreview && recommendations.length > 1 && (
        <Text style={styles.previewNotice}>
          {t('events.lockedPreview', { count: recommendations.length - 1 })}
        </Text>
      )}
    </View>
  );
}

const createStyles = (c: ThemeColors, nordic: boolean) =>
  StyleSheet.create({
    container: { gap: spacing.sm },
    kicker: { fontFamily: fonts.stamp, fontSize: 11, letterSpacing: 1.4, color: c.stamp },
    title: { fontFamily: fonts.title, fontSize: 22, color: c.ink },
    coldStart: { fontFamily: fonts.body, fontSize: 13, color: c.muted },
    chips: { gap: spacing.xs, paddingVertical: 2 },
    chip: {
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.xs,
      borderRadius: radius.pill,
      borderWidth: 1.5,
    },
    chipLabel: { fontFamily: fonts.bodyBold, fontSize: 13 },
    card: {
      backgroundColor: c.paperLight,
      borderColor: c.kraft,
      borderWidth: 1,
      borderRadius: nordic ? radius.md : radius.card,
      padding: spacing.md,
      gap: 4,
    },
    reason: { fontFamily: fonts.stamp, fontSize: 10, letterSpacing: 1.2, color: c.postalText },
    eventTitle: { fontFamily: fonts.bodyBold, fontSize: 16, color: c.ink },
    venue: { fontFamily: fonts.body, fontSize: 13, color: c.muted },
    actions: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 },
    link: { fontFamily: fonts.bodyBold, fontSize: 13, color: c.stamp },
    dismiss: { fontFamily: fonts.body, fontSize: 12, color: c.muted },
    previewNotice: {
      fontFamily: fonts.bodyBold,
      fontSize: 13,
      color: c.stamp,
      paddingVertical: spacing.xs,
    },
  });
