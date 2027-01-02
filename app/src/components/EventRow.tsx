import type { DetourEvent } from '@discover/shared';
import { useMemo, useState } from 'react';
import { Image, Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import { eventDateLine, eventText, feastDateLine } from '@/features/events/cityEvents';
import { isFeastActive, type Feast } from '@/features/events/feasts';
import { t } from '@/lib/i18n/t';
import { fonts, radius, spacing, type ThemeColors } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

// One exhibition or concert: image, what, when, how much. Opens the page of the organiser.
export function EventRow({
  event,
  now,
  showVenue = false,
  timeZone,
}: {
  event: DetourEvent;
  now: Date;
  showVenue?: boolean;
  timeZone?: string;
}) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [imageFailed, setImageFailed] = useState(false);
  const { title, description } = eventText(event);
  const kind = t(event.kind === 'concert' ? 'events.concert' : 'events.exhibition');
  const facts = [
    eventDateLine(event, now, timeZone),
    showVenue ? event.placeName : '',
    event.free ? t('outings.free') : event.priceNote,
  ].filter(Boolean);
  const { url, imageUrl, imageCredit } = event;
  const hasPhoto = Boolean(imageUrl) && !imageFailed;

  return (
    <Pressable
      accessibilityRole={url ? 'link' : 'text'}
      accessibilityHint={url ? t('events.opensSite') : undefined}
      disabled={!url}
      onPress={() => {
        if (url) Linking.openURL(url).catch(console.warn);
      }}
      style={styles.row}
    >
      <View style={styles.mediaRow}>
        {hasPhoto ? (
          <Image
            source={{ uri: imageUrl }}
            accessibilityIgnoresInvertColors
            onError={() => setImageFailed(true)}
            style={styles.thumb}
            resizeMode="cover"
          />
        ) : (
          <View style={styles.fallbackThumb} accessibilityElementsHidden>
            <Text style={styles.fallbackIcon}>{event.kind === 'concert' ? '🎵' : '🖼️'}</Text>
          </View>
        )}
        <View style={styles.body}>
          <Text style={styles.kind}>{kind.toUpperCase()}</Text>
          <Text style={styles.title}>{url ? `${title} ↗` : title}</Text>
          <Text style={styles.facts}>{facts.join(' · ')}</Text>
        </View>
      </View>
      {hasPhoto && imageCredit ? <Text style={styles.credit}>© {imageCredit}</Text> : null}
      {showVenue && description !== '' && (
        <Text style={styles.text} numberOfLines={3}>
          {description}
        </Text>
      )}
    </Pressable>
  );
}

export function FeastRow({ feast, now }: { feast: Feast; now: Date }) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const active = isFeastActive(feast, now);
  return (
    <View style={styles.row}>
      <Text style={styles.kind}>
        {active
          ? `${t('events.feast').toUpperCase()} · ${t('events.activeToday').toUpperCase()}`
          : t('events.feast').toUpperCase()}
      </Text>
      <Text style={styles.title}>{t(feast.name)}</Text>
      <Text style={styles.facts}>{feastDateLine(feast, now)}</Text>
      <Text style={styles.text}>{t(feast.text)}</Text>
      {feast.steps.length > 0 && (
        <View style={styles.steps}>
          {feast.steps.map((step) => (
            <Text key={step.id} style={styles.stepLine}>
              {feast.steps.length > 1 ? `${step.order}. ` : '• '}
              <Text style={styles.stepName}>{t(step.name)}</Text>
              {` — ${t(step.note)}`}
            </Text>
          ))}
        </View>
      )}
    </View>
  );
}

const createStyles = (c: ThemeColors) =>
  StyleSheet.create({
    row: {
      minHeight: 44,
      paddingVertical: spacing.sm,
      borderTopWidth: 1,
      borderTopColor: c.kraft,
      gap: 4,
    },
    mediaRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: spacing.sm,
    },
    thumb: {
      width: 64,
      height: 64,
      borderRadius: radius.md,
      backgroundColor: c.kraft,
    },
    fallbackThumb: {
      width: 64,
      height: 64,
      borderRadius: radius.md,
      backgroundColor: c.kraft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    fallbackIcon: { fontSize: 24 },
    body: { flex: 1, gap: 2 },
    kind: { fontFamily: fonts.stamp, fontSize: 11, letterSpacing: 1.5, color: c.stamp },
    title: { fontFamily: fonts.bodyBold, fontSize: 15, lineHeight: 21, color: c.ink },
    facts: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: c.ink },
    text: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: c.muted },
    credit: { fontFamily: fonts.body, fontSize: 11, lineHeight: 15, color: c.muted },
    steps: { marginTop: 2, gap: 2 },
    stepLine: { fontFamily: fonts.body, fontSize: 13, lineHeight: 19, color: c.ink },
    stepName: { fontFamily: fonts.bodyBold, color: c.ink },
  });
