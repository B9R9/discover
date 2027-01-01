import type { CollectedKind, DetourEvent } from '@discover/shared';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { currentEvents } from '@/features/events/cityEvents';
import { upcomingFeasts } from '@/features/events/feasts';
import { t } from '@/lib/i18n/t';
import { fonts, radius, spacing, type ThemeColors } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

import { EventRow, FeastRow } from './EventRow';
import { FilterChip } from './FilterChip';

const SHORT_LIST = 3;
const FEASTS = 2;

// The programme of the whole city, for the venues that are not in the guide (most concerts).
// Closed by default on the long list: the guide below stays the heart of the screen.
export function CityEventsSection({ events }: { events: readonly DetourEvent[] | null }) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [kind, setKind] = useState<CollectedKind>('exhibition');
  const [open, setOpen] = useState(false);
  const now = new Date();
  const list = currentEvents(events ?? [], kind, now);
  const hidden = list.length - SHORT_LIST;
  const choose = (next: CollectedKind) => {
    setKind(next);
    setOpen(false);
  };
  return (
    <View style={styles.card}>
      <Text accessibilityRole="header" style={styles.title}>
        {t('events.title')}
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
      {list.slice(0, open ? undefined : SHORT_LIST).map((event) => (
        <EventRow key={event.id} event={event} now={now} showVenue />
      ))}
      {hidden > 0 && (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: open }}
          onPress={() => setOpen(!open)}
          style={styles.more}
        >
          <Text style={styles.moreLabel}>
            {open ? t('events.less') : t('events.more', { count: hidden })}
          </Text>
        </Pressable>
      )}
      <Text style={styles.subtitle}>{t('events.nextFeasts')}</Text>
      {upcomingFeasts(now)
        .slice(0, FEASTS)
        .map((feast) => (
          <FeastRow key={`${feast.id}-${feast.from.getFullYear()}`} feast={feast} now={now} />
        ))}
      <Text style={styles.note}>{t('events.source')}</Text>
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
