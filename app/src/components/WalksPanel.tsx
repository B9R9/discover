import type { SharedWalk } from '@discover/shared';
import * as Location from 'expo-location';
import { useEffect, useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import type { CityId } from '@/features/city/cities';
import { useCity } from '@/features/city/useCity';
import { hasScenes } from '@/features/audioWalk/scenes';
import { useSession } from '@/features/account/useSession';
import { deleteWalk, reportWalk } from '@/features/social/walksApi';
import { filterWalks, type WalkFilter } from '@/features/walks/filterWalks';
import { useWalks } from '@/features/walks/useWalks';
import { t, type TranslationKey } from '@/lib/i18n/t';
import { fonts, radius, spacing, type ThemeColors } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';
import { FEATURES } from '@/features/flags/features';

import { DrawWalkModal } from './DrawWalkModal';
import { FilterChip } from './FilterChip';
import { WalkCard } from './WalkCard';
import { WalkViewerModal } from './WalkViewerModal';

const SKYLINES: Record<CityId, number> = {
  helsinki: require('../../assets/images/helsinki.png'),
  paris: require('../../assets/images/paris.png'),
};

const FILTERS: { key: WalkFilter; label: TranslationKey }[] = [
  { key: 'all', label: 'walks.filter.all' },
  { key: 'short', label: 'walks.filter.short' },
  { key: 'near', label: 'walks.filter.near' },
];

// The walks made by Détour are open to everyone; drawing, deleting and reporting need an account.
export function WalksPanel() {
  const { colors, nordic } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const session = useSession();
  // Without the Cercle there is no account: the walks are read only.
  const signedIn = FEATURES.circle && Boolean(session);
  const city = useCity();
  const [walks, reload] = useWalks();
  const [filter, setFilter] = useState<WalkFilter>('all');
  const [here, setHere] = useState<[number, number] | null>(null);
  const [chosenId, setChosenId] = useState<string | null>(null);
  const [opened, setOpened] = useState<SharedWalk | null>(null);
  const [drawing, setDrawing] = useState(false);
  const [message, setMessage] = useState<TranslationKey | null>(null);

  useEffect(() => {
    if (filter !== 'near') return;
    Location.getLastKnownPositionAsync()
      .then((position) => {
        if (position) setHere([position.coords.longitude, position.coords.latitude]);
      })
      .catch(console.warn);
  }, [filter]);

  const [audioChosen, setOnlyAudio] = useState(false);
  // A city without audio walks yet has neither the filter nor the "listen to the city" banner.
  const hasAudio = walks.some(hasScenes);
  const onlyAudio = audioChosen && hasAudio;
  const shown = useMemo(() => {
    const list = filterWalks(walks, filter, here);
    if (onlyAudio) return list.filter(hasScenes);
    if (nordic && filter === 'all') {
      return list.sort((a, b) => Number(hasScenes(b)) - Number(hasScenes(a)));
    }
    return list;
  }, [walks, filter, here, nordic, onlyAudio]);

  async function act(action: () => ReturnType<typeof deleteWalk>, success?: TranslationKey) {
    const result = await action();
    setMessage(result.ok ? (success ?? null) : result.error);
    if (result.ok) reload();
  }

  return (
    <View style={styles.panel}>
      <ScrollView contentContainerStyle={styles.content}>
        {nordic && hasAudio && (
          <View style={styles.hero}>
            <Image source={SKYLINES[city.id]} style={styles.skyline} accessible={false} />
            <Text style={styles.headline}>{t(city.listenLine)}</Text>
          </View>
        )}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chips}
        >
          {hasAudio && (
            <FilterChip
              label={t('walks.audioOnly')}
              selected={onlyAudio}
              onPress={() => setOnlyAudio(!onlyAudio)}
            />
          )}
          {FILTERS.map(({ key, label }) => (
            <FilterChip
              key={key}
              label={t(label)}
              selected={filter === key && !(onlyAudio && key === 'all')}
              onPress={() => {
                if (key === 'all') setOnlyAudio(false);
                setFilter(key);
              }}
            />
          ))}
        </ScrollView>
        <View style={styles.list}>
          {shown.length === 0 && <Text style={styles.hint}>{t('walks.empty')}</Text>}
          {shown.map((walk) => (
            <WalkCard
              key={walk.id}
              walk={walk}
              chosen={walk.id === chosenId}
              signedIn={signedIn}
              onChoose={() => setChosenId(walk.id === chosenId ? null : walk.id)}
              onOpen={() => setOpened(walk)}
              onDelete={() => {
                act(() => deleteWalk(walk.id)).catch(console.warn);
              }}
              onReport={() => {
                act(() => reportWalk(walk.id), 'walks.reported').catch(console.warn);
              }}
            />
          ))}
        </View>
        {message && (
          <Text style={styles.hint} accessibilityLiveRegion="polite">
            {t(message)}
          </Text>
        )}
        {FEATURES.circle && !signedIn && <Text style={styles.hint}>{t('walks.signIn')}</Text>}
      </ScrollView>
      {signedIn && (
        <Pressable accessibilityRole="button" onPress={() => setDrawing(true)} style={styles.fab}>
          <Text style={styles.fabLabel}>+ {t('walks.leave').toUpperCase()}</Text>
        </Pressable>
      )}
      <WalkViewerModal walk={opened} onClose={() => setOpened(null)} />
      <DrawWalkModal
        visible={drawing}
        onClose={() => setDrawing(false)}
        onPublished={() => {
          setDrawing(false);
          setMessage('walks.published');
          reload();
        }}
      />
    </View>
  );
}

const createStyles = (c: ThemeColors) =>
  StyleSheet.create({
    panel: { flex: 1 },
    hero: { borderRadius: radius.lg, overflow: 'hidden', backgroundColor: c.tabBar },
    skyline: { width: '100%', height: 148, resizeMode: 'cover' },
    headline: {
      fontFamily: fonts.title,
      color: c.onTabBar,
      fontSize: 25,
      padding: spacing.lg,
    },
    content: { paddingBottom: 120, gap: spacing.md },
    chips: { gap: spacing.sm },
    // The stamp sticks out 14 px above and 8 px right of a card: a ScrollView would cut it.
    list: { gap: spacing.lg, paddingTop: spacing.lg, paddingRight: spacing.sm },
    hint: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: c.muted },
    fab: {
      position: 'absolute',
      right: spacing.lg,
      bottom: spacing.lg,
      minHeight: 52,
      paddingHorizontal: spacing.lg + 2,
      borderRadius: radius.pill,
      backgroundColor: c.stamp,
      justifyContent: 'center',
      elevation: 6,
    },
    fabLabel: { fontFamily: fonts.stamp, fontSize: 14, letterSpacing: 0.6, color: c.onStamp },
  });
