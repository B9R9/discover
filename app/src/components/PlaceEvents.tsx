import type { DetourEvent } from '@discover/shared';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { eventsAtPlace } from '@/features/events/cityEvents';
import { feastsAtPlace, type Feast } from '@/features/events/feasts';
import { t } from '@/lib/i18n/t';
import { fonts, spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

import { EventRow, FeastRow } from './EventRow';

const SHORT_LIST = 2;

// What happens at a guide place now and soon. Nothing at all when there is nothing to say.
export function PlaceEvents({
  placeId,
  events,
}: {
  placeId: string;
  events: readonly DetourEvent[] | null;
}) {
  const now = new Date();
  const feasts = feastsAtPlace(placeId, now);
  const here = eventsAtPlace(events ?? [], placeId, now);
  if (feasts.length + here.length === 0) return null;
  return <EventList feasts={feasts} events={here} now={now} />;
}

// Two events, the others on demand.
export function EventList({
  feasts = [],
  events: here,
  now,
}: {
  feasts?: readonly Feast[];
  events: readonly DetourEvent[];
  now: Date;
}) {
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  const hidden = here.length - SHORT_LIST;
  return (
    <View style={{ gap: spacing.xs }}>
      <Text style={{ fontFamily: fonts.bodyBold, fontSize: 15, color: colors.ink }}>
        {t('events.here')}
      </Text>
      {feasts.map((feast) => (
        <FeastRow key={`${feast.id}-${feast.from.getFullYear()}`} feast={feast} now={now} />
      ))}
      {here.slice(0, open ? undefined : SHORT_LIST).map((event) => (
        <EventRow key={event.id} event={event} now={now} />
      ))}
      {hidden > 0 && (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: open }}
          onPress={() => setOpen(!open)}
          style={{ minHeight: 44, justifyContent: 'center' }}
        >
          <Text style={{ fontFamily: fonts.bodyBold, color: colors.stamp }}>
            {open ? t('events.less') : t('events.more', { count: hidden })}
          </Text>
        </Pressable>
      )}
    </View>
  );
}
