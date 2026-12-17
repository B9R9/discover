import type { SharedWalk } from '@discover/shared';
import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';

import { useAudioGuide, type GuideStatus } from '@/features/audioWalk/useAudioGuide';
import { t } from '@/lib/i18n/t';
import { fonts, spacing, type ThemeColors } from '@/theme/tokens';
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
export function AudioGuidePanel({ walk }: { walk: SharedWalk }) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [listening, setListening] = useState(false);
  const [recording, setRecording] = useState(false);
  const [showText, setShowText] = useState(false);
  const guide = useAudioGuide(walk, listening);
  const count = guide.clips.length;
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
          <Text style={styles.hint}>{t('audioWalk.warning')}</Text>
          <Button label={t('audioWalk.start')} onPress={() => setListening(true)} />
        </>
      )}
      {listening && (
        <>
          <Text style={styles.status} accessibilityLiveRegion="polite">
            {statusText(
              guide.status,
              guide.heard,
              count,
              current ? guide.clips.indexOf(current) + 1 : 0,
            )}
          </Text>
          {current && (
            <>
              <Button label={t('audioWalk.replay')} onPress={guide.replay} variant="secondary" />
              <Button
                label={t('audioWalk.showText')}
                onPress={() => setShowText(!showText)}
                variant="secondary"
              />
              {showText && <Text style={styles.transcript}>{current.transcript}</Text>}
            </>
          )}
          <Button
            label={t('audioWalk.end')}
            onPress={() => setListening(false)}
            variant="secondary"
          />
        </>
      )}
      {canDescribe && !listening && (
        <Button
          label={t('audioWalk.describe')}
          onPress={() => setRecording(true)}
          variant="secondary"
        />
      )}
      {recording && <RecordClipSheet walkId={walk.id} onClose={() => setRecording(false)} />}
    </ScrollView>
  );
}

const createStyles = (c: ThemeColors) =>
  StyleSheet.create({
    scroll: { flexGrow: 0, flexShrink: 1, maxHeight: '50%' },
    panel: { gap: spacing.sm, padding: spacing.lg },
    title: { fontFamily: fonts.stamp, fontSize: 14, lineHeight: 20, color: c.ink },
    status: { fontFamily: fonts.bodyBold, fontSize: 18, lineHeight: 26, color: c.ink },
    hint: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: c.muted },
    transcript: { fontFamily: fonts.body, fontSize: 18, lineHeight: 28, color: c.ink },
  });
