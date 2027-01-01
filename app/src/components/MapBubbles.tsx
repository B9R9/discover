import type { DetourEvent, SharedWalk } from '@discover/shared';
import { Linking, ScrollView, StyleSheet, View } from 'react-native';

import type { CachedPlace } from '@/db/placesCache';
import { walkTitle } from '@/features/city/cities';
import { guideText } from '@/features/places/guideText';
import { formatDistance, formatWalkDuration } from '@/lib/format';
import { isTranslationKey, t } from '@/lib/i18n/t';
import { spacing } from '@/theme/tokens';

import { Button } from './Button';
import { MapBubble } from './MapBubble';
import { PlaceEvents } from './PlaceEvents';

interface PlaceBubbleProps {
  place: CachedPlace;
  icon: string;
  // null while the programme of the city is loading.
  events: readonly DetourEvent[] | null;
  routeLoading: boolean;
  // A walk starts at this place: the second button opens it.
  walkFromHere: boolean;
  onRoute: () => void;
  // Null while a walk is on: the map then only shows that one.
  onWalks: (() => void) | null;
  onClose: () => void;
}

export function PlaceBubble({
  place,
  icon,
  events,
  routeLoading,
  walkFromHere,
  onRoute,
  onWalks,
  onClose,
}: PlaceBubbleProps) {
  const guide = guideText(place.id);
  return (
    <MapBubble
      icon={icon}
      kicker={categoryName(place.category)}
      title={place.name}
      text={guide?.description}
      onClose={onClose}
    >
      <ScrollView style={styles.events}>
        <PlaceEvents key={place.id} placeId={place.id} events={events} />
      </ScrollView>
      <Button label={routeLoading ? '…' : t('bubble.route')} onPress={onRoute} />
      <View style={styles.pair}>
        {onWalks && (
          <View style={styles.half}>
            <Button
              variant="secondary"
              label={t(walkFromHere ? 'bubble.walkFromHere' : 'bubble.walks')}
              onPress={onWalks}
            />
          </View>
        )}
        {guide && (
          <View style={styles.half}>
            <Button
              variant="secondary"
              label={t('bubble.info')}
              onPress={() => Linking.openURL(guide.url).catch(console.warn)}
            />
          </View>
        )}
      </View>
    </MapBubble>
  );
}

interface WalkBubbleProps {
  walk: SharedWalk;
  routeLoading: boolean;
  // Null when this walk is already on.
  onStart: (() => void) | null;
  onRoute: () => void;
  onClose: () => void;
}

export function WalkBubble({ walk, routeLoading, onStart, onRoute, onClose }: WalkBubbleProps) {
  return (
    <MapBubble
      icon="🛤️"
      kicker={t('bubble.walk')}
      title={capitalized(walkTitle(walk.name))}
      stats={`${formatDistance(walk.distanceMeters)} · ${formatWalkDuration(walk.durationSeconds)}`}
      text={t('bubble.walkNote')}
      onClose={onClose}
    >
      {onStart && <Button label={t('bubble.startWalk')} onPress={onStart} />}
      <Button
        variant={onStart ? 'secondary' : 'primary'}
        label={routeLoading ? '…' : t('bubble.toStart')}
        onPress={onRoute}
      />
    </MapBubble>
  );
}

function capitalized(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function categoryName(category: string | null): string {
  const key = `bubble.category.${category}`;
  return isTranslationKey(key) ? t(key) : t('category.other');
}

const styles = StyleSheet.create({
  // The bubble never covers the whole map: a long programme scrolls inside it.
  events: { maxHeight: 200, flexGrow: 0 },
  pair: { flexDirection: 'row', gap: spacing.sm },
  half: { flex: 1 },
});
