import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import type { EventVenue } from '@/features/events/cityEvents';
import { t } from '@/lib/i18n/t';
import { fonts, radius, spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

import { EventList } from './PlaceEvents';

// The programme of a venue touched on the map. No itinerary: the venue is not a discovered place.
export function EventVenueCard({ venue, onClose }: { venue: EventVenue; onClose: () => void }) {
  const { colors } = useTheme();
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
        <EventList events={venue.events} now={new Date()} />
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
});
