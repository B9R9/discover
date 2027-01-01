import type { LocationObject } from 'expo-location';
import { hasScenes } from '@/features/audioWalk/scenes';
import type { SharedWalk } from '@discover/shared';
import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';

import { useAudioGuide, type GuideStatus } from '@/features/audioWalk/useAudioGuide';
import { clipTitle, type RoutedClip } from '@/features/audioWalk/useWalkClips';
import { t } from '@/lib/i18n/t';
import { fonts, radius, spacing, type ThemeColors } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';
import { FEATURES } from '@/features/flags/features';

import { Button } from './Button';
import { RecordClipSheet } from './RecordClipSheet';

function statusText(status: GuideStatus, heard: number, count: number, index: number): string {
  switch (status.kind) {
    case 'playing':
      return t('audioWalk.status.playing', { index, count });
    case 'manual':
      return t('audioWalk.status.manual');
    case 'away':
      return t('audioWalk.status.away');
    default:
      return t('audioWalk.status.walking', { done: heard, count });
  }
}

// Under the walk's map: listen to its clips as you reach them, or, on your own walk, describe a spot.
export function AudioGuidePanel({
  walk,
  clips,
  fix,
}: {
  walk: SharedWalk;
  clips: readonly RoutedClip[];
  fix: LocationObject | null;
}) {
  const { colors, nordic } = useTheme();
  const styles = useMemo(() => createStyles(colors, nordic), [colors, nordic]);
  const [listening, setListening] = useState(false);
  const [recording, setRecording] = useState(false);
  const [showText, setShowText] = useState(false);
  const [automatic, setAutomatic] = useState(false);
  const immersive = hasScenes(walk);
  const guide = useAudioGuide(walk, clips, listening, automatic ? fix : null);
  const count = guide.clips.length;
  const recorded = guide.clips.some((clip) => clip.narrated);
  const immersiveIntro = recorded ? 'audioWalk.introRecorded' : 'audioWalk.intro';
  const current = guide.status.kind === 'playing' ? guide.status.clip : null;
  const canDescribe =
    FEATURES.audioRecording && walk.mine && walk.pieces.some((piece) => piece.length > 1);
  if (count === 0 && !canDescribe) return null;

  return (
    // A transcript is up to 1,000 characters: it scrolls here instead of pushing the buttons off screen.
    <ScrollView style={styles.scroll} contentContainerStyle={styles.panel}>
      {count > 0 && <Text style={styles.title}>{t('audioWalk.count', { count })}</Text>}
      {count > 0 && !listening && (
        <>
          <Text style={styles.hint}>{t(immersive ? immersiveIntro : 'audioWalk.warning')}</Text>
          <Button
            onDark={nordic}
            label={t('audioWalk.auto')}
            onPress={() => {
              setAutomatic(true);
              setListening(true);
            }}
          />
          <Button
            onDark={nordic}
            label={t('audioWalk.free')}
            variant="secondary"
            onPress={() => {
              setAutomatic(false);
              setListening(true);
            }}
          />
        </>
      )}
      {listening && (
        <>
          <Text style={styles.status} accessibilityLiveRegion="polite">
            {guide.failed
              ? t('audioWalk.failed')
              : guide.paused
                ? t('audioWalk.paused')
                : !automatic && !current
                  ? t('audioWalk.choose')
                  : statusText(
                      guide.status,
                      guide.heard,
                      count,
                      current ? guide.clips.indexOf(current) + 1 : 0,
                    )}
          </Text>
          {current && (
            <Button
              onDark={nordic}
              label={
                guide.paused && current.story
                  ? 'Relire le récit'
                  : t(guide.paused ? 'audioWalk.resume' : 'audioWalk.pause')
              }
              onPress={guide.paused ? guide.resume : guide.pause}
            />
          )}
          {guide.last && (
            <>
              {typeof guide.last.audioUrl === 'number' && (
                <Text style={styles.title}>{clipTitle(guide.last)}</Text>
              )}
              {showText && <Text style={styles.transcript}>{guide.last.transcript}</Text>}
              <Button
                onDark={nordic}
                label={t('audioWalk.showText')}
                onPress={() => setShowText(!showText)}
                variant="secondary"
              />
            </>
          )}
          <Button
            onDark={nordic}
            label={t('audioWalk.end')}
            onPress={() => setListening(false)}
            variant="secondary"
          />
          {guide.clips.map((clip, index) => (
            <Button
              onDark={nordic}
              key={clip.id}
              label={String(index + 1) + ' · ' + clipTitle(clip).slice(0, 21)}
              variant="secondary"
              onPress={() => {
                setAutomatic(false);
                guide.play(clip);
              }}
            />
          ))}
        </>
      )}
      {canDescribe && !listening && (
        <Button
          onDark={nordic}
          label={t('audioWalk.describe')}
          onPress={() => setRecording(true)}
          variant="secondary"
        />
      )}
      {recording && <RecordClipSheet walkId={walk.id} onClose={() => setRecording(false)} />}
    </ScrollView>
  );
}

const createStyles = (colors: ThemeColors, nordic: boolean) => {
  const c = nordic ? { ...colors, ink: colors.onTabBar, muted: colors.onTabBar } : colors;
  return StyleSheet.create({
    scroll: {
      flexGrow: 0,
      flexShrink: 1,
      maxHeight: '50%',
      ...(nordic ? { backgroundColor: c.tabBar, borderRadius: radius.md, margin: spacing.sm } : {}),
    },
    panel: { gap: spacing.sm, padding: spacing.lg },
    title: {
      fontFamily: nordic ? fonts.bodyBold : fonts.stamp,
      fontSize: 14,
      lineHeight: 20,
      color: nordic ? c.lantern : c.ink,
    },
    status: { fontFamily: fonts.bodyBold, fontSize: 18, lineHeight: 26, color: c.ink },
    hint: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: c.muted },
    transcript: { fontFamily: fonts.body, fontSize: 18, lineHeight: 28, color: c.ink },
  });
};
