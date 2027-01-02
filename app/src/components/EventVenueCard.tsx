import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { feastDateLine, type EventVenue } from '@/features/events/cityEvents';
import { t } from '@/lib/i18n/t';
import { fonts, radius, spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

import { AddToPlannerButton } from './AddToPlannerButton';
import { EventList } from './PlaceEvents';

// The programme of a venue or active feast stop touched on the map.
export function EventVenueCard({ venue, onClose }: { venue: EventVenue; onClose: () => void }) {
  const { colors } = useTheme();
  const now = new Date();
  const stop = venue.feastStop;
  return (
    <View style={[styles.card, { backgroundColor: colors.paperLight, borderColor: colors.ink }]}>
      <View style={styles.header}>
        <Text accessibilityRole="header" style={[styles.name, { color: colors.ink }]}>
          {venue.name}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('events.close')}
          onPress={onClose}
          style={styles.close}
        >
          <Text style={{ color: colors.ink, fontSize: 20 }}>✕</Text>
        </Pressable>
      </View>
      <ScrollView style={styles.list}>
        {stop ? (
          <View style={styles.feastBox}>
            <Text style={[styles.feastTag, { color: colors.stamp }]}>
              {`${t('events.feast').toUpperCase()} · ${t(stop.feast.name).toUpperCase()}`}
            </Text>
            <Text style={[styles.feastDate, { color: colors.ink }]}>
              {feastDateLine(stop.feast, now)}
            </Text>
            <Text style={[styles.feastNote, { color: colors.ink }]}>{t(stop.step.note)}</Text>
            <Text style={[styles.feastSummary, { color: colors.muted }]}>{t(stop.feast.text)}</Text>
            <AddToPlannerButton
              itemType="feast"
              targetId={stop.feast.id}
              title={t(stop.feast.name)}
              compact
            />
          </View>
        ) : null}
        {venue.events.length > 0 && (
          <EventList events={venue.events} now={now} timeZone={venue.timeZone} />
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    position: 'absolute',
    bottom: spacing.lg,
    left: spacing.md,
    right: spacing.md,
    borderWidth: 2,
    borderRadius: radius.card,
    padding: spacing.md,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  name: { flex: 1, fontFamily: fonts.title, fontSize: 20 },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  list: { maxHeight: 280, flexGrow: 0 },
  feastBox: { gap: 4, paddingVertical: spacing.xs },
  feastTag: { fontFamily: fonts.stamp, fontSize: 11, letterSpacing: 1.5 },
  feastDate: { fontFamily: fonts.bodyBold, fontSize: 14 },
  feastNote: { fontFamily: fonts.body, fontSize: 15, lineHeight: 21 },
  feastSummary: { fontFamily: fonts.body, fontSize: 13, lineHeight: 19 },
});
