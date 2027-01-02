import type { CollectedKind, DetourEvent } from '@discover/shared';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { CITIES, type CityId } from '@/features/city/cities';
import { currentEvents } from '@/features/events/cityEvents';
import { upcomingFeasts } from '@/features/events/feasts';
import { t } from '@/lib/i18n/t';
import { fonts, radius, spacing, type ThemeColors } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

import { EventRow, FeastRow } from './EventRow';
import { FilterChip } from './FilterChip';

const SHORT_LIST = 3;
// Paris has hundreds of concerts: unfolding them all at once would freeze the screen.
const STEP = 20;

// The programme of the whole city, for the venues that are not in the guide (most concerts).
// Closed by default on the long list: the guide below stays the heart of the screen.
export function CityEventsSection({
  city,
  events,
}: {
  city: CityId;
  events: readonly DetourEvent[] | null;
}) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [kind, setKind] = useState<CollectedKind>('exhibition');
  const [shown, setShown] = useState(SHORT_LIST);
  const now = new Date();
  const destination = CITIES[city];
  const title =
    city === 'helsinki'
      ? t('events.title')
      : city === 'paris'
        ? t('events.titleParis')
        : t('events.titleDestination', { city: destination.name });
  const source =
    city === 'helsinki'
      ? t('events.source')
      : city === 'paris'
        ? t('events.sourceParis')
        : t('events.sourceDestination', { city: destination.name });
  const list = currentEvents(events ?? [], kind, now, destination.timeZone);
  const hidden = list.length - shown;
  const choose = (next: CollectedKind) => {
    setKind(next);
    setShown(SHORT_LIST);
  };
  return (
    <View style={styles.card}>
      <Text accessibilityRole="header" style={styles.title}>
        {title}
      </Text>
      <View style={styles.chips}>
        <FilterChip
          label={t('events.exhibitions')}
          selected={kind === 'exhibition'}
          onPress={() => choose('exhibition')}
        />
        <FilterChip
          label={t('events.concerts')}
          selected={kind === 'concert'}
          onPress={() => choose('concert')}
        />
      </View>
      {events && list.length === 0 && <Text style={styles.note}>{t('events.empty')}</Text>}
      {list.slice(0, shown).map((event) => (
        <EventRow
          key={event.id}
          event={event}
          now={now}
          showVenue
          timeZone={destination.timeZone}
        />
      ))}
      {list.length > SHORT_LIST && (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: shown > SHORT_LIST }}
          onPress={() => setShown(hidden > 0 ? shown + STEP : SHORT_LIST)}
          style={styles.more}
        >
          <Text style={styles.moreLabel}>
            {hidden > 0 ? t('events.more', { count: Math.min(hidden, STEP) }) : t('events.less')}
          </Text>
        </Pressable>
      )}
      {city === 'helsinki' && (
        <>
          <Text style={styles.subtitle}>{t('events.nextFeasts')}</Text>
          {upcomingFeasts(now).map((feast) => (
            <FeastRow key={`${feast.id}-${feast.from.getFullYear()}`} feast={feast} now={now} />
          ))}
        </>
      )}
      <Text style={styles.note}>{source}</Text>
    </View>
  );
}

const createStyles = (c: ThemeColors) =>
  StyleSheet.create({
    card: {
      gap: spacing.sm,
      padding: spacing.lg,
      borderRadius: radius.md,
      backgroundColor: c.paperLight,
    },
    title: { fontFamily: fonts.title, fontSize: 24, color: c.ink },
    subtitle: { fontFamily: fonts.bodyBold, fontSize: 16, color: c.ink, marginTop: spacing.sm },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
    more: { minHeight: 44, justifyContent: 'center' },
    moreLabel: { fontFamily: fonts.bodyBold, color: c.stamp },
    note: { fontFamily: fonts.body, fontSize: 12, lineHeight: 18, color: c.muted },
  });
