import { MAX_CLIP_MS, SAFETY_TAGS, type ClipKind, type SafetyTag } from '@discover/shared';
import { useAudioPlayer } from 'expo-audio';
import { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { publishClip } from '@/features/audioWalk/clipsApi';
import { useClipRecorder, type RecordedClip } from '@/features/audioWalk/useClipRecorder';
import { t, type TranslationKey } from '@/lib/i18n/t';
import { fonts, radius, spacing, type ThemeColors } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

import { Button } from './Button';
import { FilterChip } from './FilterChip';
import { Sheet } from './Sheet';

const POOR_ACCURACY_METERS = 25;

// Spec balades-audio, flow 1: choose the kind, record 3 to 30 s, write what was said, keep.
export function RecordClipSheet({ walkId, onClose }: { walkId: string; onClose: () => void }) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const rec = useClipRecorder();
  const [kind, setKind] = useState<ClipKind>('description');
  const [tags, setTags] = useState<SafetyTag[]>([]);
  const [clip, setClip] = useState<RecordedClip | null>(null);
  const [text, setText] = useState('');
  const [message, setMessage] = useState<TranslationKey | null>(null);
  const [busy, setBusy] = useState(false);
  const player = useAudioPlayer(clip?.uri ?? null);
  const limit = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { locate } = rec;

  useEffect(locate, [locate]);
  useEffect(() => () => clearTimeout(limit.current ?? undefined), []);

  async function finish() {
    clearTimeout(limit.current ?? undefined);
    const outcome = await rec.stop();
    if (outcome === 'too_short') setMessage('audioWalk.tooShort');
    else if (outcome && typeof outcome === 'object') setClip(outcome);
  }

  async function begin() {
    setMessage(null);
    // The clip belongs where it is said: a fresh fix for each one.
    rec.locate();
    if ((await rec.start()) === 'denied') return setMessage('audioWalk.micDenied');
    // Rule 1: stopped at 30 s whatever happens.
    limit.current = setTimeout(() => void finish(), MAX_CLIP_MS);
  }

  async function keep() {
    if (!clip || !rec.fix || busy) return;
    if (!text.trim()) return setMessage('audioWalk.needText');
    setBusy(true);
    const result = await publishClip(
      walkId,
      {
        ...rec.fix,
        kind,
        safetyTags: kind === 'safety' ? tags : [],
        durationMs: clip.durationMs,
        transcript: text,
      },
      clip.uri,
    ).finally(() => setBusy(false));
    if (!result.ok) return setMessage(result.error);
    setClip(null);
    setText('');
    setMessage('audioWalk.saved');
  }

  const accuracy = rec.fix?.accuracyMeters;
  const where =
    accuracy === undefined
      ? t('audioWalk.positionNone')
      : accuracy > POOR_ACCURACY_METERS
        ? t('audioWalk.positionPoor', { meters: accuracy })
        : t('audioWalk.position', { meters: accuracy });

  return (
    <Sheet visible title={t('audioWalk.describe')} onClose={onClose}>
      {!clip && !rec.recording && (
        <>
          <Text style={styles.title}>{t('audioWalk.guideTitle')}</Text>
          <Text style={styles.hint}>{t('audioWalk.guide')}</Text>
          <View style={styles.chips}>
            {(['description', 'safety'] as const).map((value) => (
              <FilterChip
                key={value}
                label={t(`audioWalk.kind.${value}`)}
                selected={kind === value}
                onPress={() => setKind(value)}
              />
            ))}
          </View>
          {kind === 'safety' && (
            <View style={styles.chips}>
              {SAFETY_TAGS.map((tag) => (
                <FilterChip
                  key={tag}
                  label={t(`audioWalk.tag.${tag}`)}
                  selected={tags.includes(tag)}
                  onPress={() =>
                    setTags(tags.includes(tag) ? tags.filter((x) => x !== tag) : [...tags, tag])
                  }
                />
              ))}
            </View>
          )}
          <Text style={styles.hint} accessibilityLiveRegion="polite">
            {where}
          </Text>
          {rec.fix && <Button label={t('audioWalk.record')} onPress={() => void begin()} />}
        </>
      )}
      {rec.recording && (
        <>
          <Text style={styles.title} accessibilityLiveRegion="polite">
            {t('audioWalk.elapsed', { seconds: Math.floor(rec.elapsedMs / 1000) })}
          </Text>
          <Button label={t('audioWalk.stop')} onPress={() => void finish()} />
        </>
      )}
      {clip && (
        <>
          <Button label={t('audioWalk.listen')} onPress={() => player.play()} variant="secondary" />
          <Text style={styles.label}>{t('audioWalk.textLabel')}</Text>
          <Text style={styles.hint}>{t('audioWalk.textHint')}</Text>
          <TextInput
            style={styles.input}
            value={text}
            onChangeText={setText}
            multiline
            maxLength={1000}
            accessibilityLabel={t('audioWalk.textLabel')}
          />
          <Button label={t('audioWalk.keep')} onPress={() => void keep()} />
          <Button label={t('audioWalk.redo')} onPress={() => setClip(null)} variant="secondary" />
        </>
      )}
      {message && <Text style={styles.message}>{t(message)}</Text>}
    </Sheet>
  );
}

const createStyles = (c: ThemeColors) =>
  StyleSheet.create({
    title: { fontFamily: fonts.bodyBold, fontSize: 16, lineHeight: 22, color: c.ink },
    label: { fontFamily: fonts.bodyBold, fontSize: 14, lineHeight: 20, color: c.ink },
    hint: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: c.muted },
    message: { fontFamily: fonts.bodyBold, fontSize: 14, lineHeight: 20, color: c.ink },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
    input: {
      fontFamily: fonts.body,
      borderWidth: 1,
      borderColor: c.ink,
      borderRadius: radius.card,
      padding: spacing.md,
      minHeight: 88,
      fontSize: 16,
      color: c.ink,
      backgroundColor: c.paperWhite,
      textAlignVertical: 'top',
    },
  });
