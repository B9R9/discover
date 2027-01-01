import { createAudioPlayer, type AudioPlayer } from 'expo-audio';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';

import { voiceTrials } from '@/features/audioWalk/voiceTrials';
import { t } from '@/lib/i18n/t';
import { fonts, spacing, type ThemeColors } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

import { SectionLabel } from './SettingsRows';

// Settings rows that play each voice trial, one at a time.
export function VoiceTrialSection() {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const player = useRef<AudioPlayer | null>(null);
  const [playing, setPlaying] = useState<number | null>(null);

  function stop() {
    player.current?.remove();
    player.current = null;
    setPlaying(null);
  }

  useEffect(() => stop, []);

  function toggle(index: number) {
    const wasPlaying = playing === index;
    stop();
    if (wasPlaying) return;
    const next = createAudioPlayer(voiceTrials[index]!.sound);
    next.addListener('playbackStatusUpdate', (status) => {
      if (status.didJustFinish && player.current === next) stop();
    });
    player.current = next;
    next.play();
    setPlaying(index);
  }

  if (voiceTrials.length === 0) return null;
  return (
    <>
      <SectionLabel>{t('voiceTrials.title')}</SectionLabel>
      <Text style={styles.hint}>{t('voiceTrials.hint')}</Text>
      {voiceTrials.map((trial, index) => (
        <Pressable
          key={trial.label}
          accessibilityRole="button"
          accessibilityState={{ selected: playing === index }}
          onPress={() => toggle(index)}
          style={styles.row}
        >
          <Text style={styles.label}>{t(trial.label)}</Text>
          <Text style={styles.action}>
            {t(playing === index ? 'voiceTrials.stop' : 'voiceTrials.play')}
          </Text>
        </Pressable>
      ))}
    </>
  );
}

const createStyles = (c: ThemeColors) =>
  StyleSheet.create({
    hint: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: c.ink },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
      minHeight: 56,
      paddingVertical: spacing.sm,
      borderTopWidth: StyleSheet.hairlineWidth * 2,
      borderTopColor: c.muted,
    },
    label: { flex: 1, fontFamily: fonts.stamp, fontSize: 15, lineHeight: 22, color: c.ink },
    action: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: c.stamp },
  });
