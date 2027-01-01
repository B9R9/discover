import { ScrollView, StyleSheet } from 'react-native';

import type { EventVenue } from '@/features/events/cityEvents';
import { t } from '@/lib/i18n/t';

import { MapBubble } from './MapBubble';
import { EventList } from './PlaceEvents';

// The programme of a venue touched on the map. No itinerary: the venue is not a discovered place.
export function EventVenueCard({ venue, onClose }: { venue: EventVenue; onClose: () => void }) {
  return (
    <MapBubble icon="🎭" kicker={t('bubble.venue')} title={venue.name} onClose={onClose}>
      <ScrollView style={styles.list}>
        <EventList events={venue.events} now={new Date()} />
      </ScrollView>
    </MapBubble>
  );
}

const styles = StyleSheet.create({
  list: { maxHeight: 280, flexGrow: 0 },
});
