import type { DetourEvent } from '@discover/shared';
import { useMemo } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import { eventDateLine, eventText, feastDateLine } from '@/features/events/cityEvents';
import type { Feast } from '@/features/events/feasts';
import { t } from '@/lib/i18n/t';
import { fonts, spacing, type ThemeColors } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

// One exhibition or concert: what, when, how much. Opens the page of the organiser.
export function EventRow({
  event,
  now,
  showVenue = false,
}: {
  event: DetourEvent;
  now: Date;
  showVenue?: boolean;
}) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { title, description } = eventText(event);
  const kind = t(event.kind === 'concert' ? 'events.concert' : 'events.exhibition');
  const facts = [
    eventDateLine(event, now),
    showVenue ? event.placeName : '',
    event.free ? t('outings.free') : event.priceNote,
  ].filter(Boolean);
  const { url } = event;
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
      <Text style={styles.kind}>{kind.toUpperCase()}</Text>
      <Text style={styles.title}>{url ? `${title} ↗` : title}</Text>
      <Text style={styles.facts}>{facts.join(' · ')}</Text>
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
  return (
    <View style={styles.row}>
      <Text style={styles.kind}>{t('events.feast').toUpperCase()}</Text>
      <Text style={styles.title}>{t(feast.name)}</Text>
      <Text style={styles.facts}>{feastDateLine(feast, now)}</Text>
      <Text style={styles.text}>{t(feast.text)}</Text>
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
      gap: 2,
    },
    kind: { fontFamily: fonts.stamp, fontSize: 11, letterSpacing: 1.5, color: c.stamp },
    title: { fontFamily: fonts.bodyBold, fontSize: 15, lineHeight: 21, color: c.ink },
    facts: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: c.ink },
    text: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: c.muted },
  });
