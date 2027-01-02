import type { SharedWalk } from '@discover/shared';
import type { ReactNode } from 'react';
import { Linking, StyleSheet, View } from 'react-native';

import type { CachedPlace } from '@/db/placesCache';
import { guideText } from '@/features/places/guideText';
import { usePoiAudio } from '@/features/places/usePoiAudio';
import { formatDistance, formatWalkDuration } from '@/lib/format';
import { isTranslationKey, t } from '@/lib/i18n/t';
import { spacing } from '@/theme/tokens';

import { AddToPlannerButton } from './AddToPlannerButton';
import { Button } from './Button';
import { HistoricalPlaceTabs } from './HistoricalPlaceTabs';
import { MapBubble } from './MapBubble';

interface PlaceBubbleProps {
  place: CachedPlace;
  icon: string;
  routeLoading: boolean;
  // A walk starts at this place: the second button opens it.
  walkFromHere: boolean;
  onRoute: () => void;
  // Null while a walk is on: the map then only shows that one.
  onWalks: (() => void) | null;
  onOpenPage?: () => void;
  onClose: () => void;
  details?: ReactNode;
}

export function PlaceBubble({
  place,
  icon,
  routeLoading,
  walkFromHere,
  onRoute,
  onWalks,
  onOpenPage,
  onClose,
  details,
}: PlaceBubbleProps) {
  const guide = guideText(place.id);
  const { playing, toggle, stop } = usePoiAudio(guide);
  const richTabs = Boolean(guide?.history || guide?.tips);

  const handleClose = () => {
    stop();
    onClose();
  };

  return (
    <MapBubble
      icon={icon}
      kicker={categoryName(place.category)}
      title={place.name}
      text={richTabs ? undefined : guide?.description}
      details={
        <>
          {guide && richTabs && <HistoricalPlaceTabs key={place.id} details={guide} />}
          {details}
        </>
      }
      onClose={handleClose}
    >
      <Button label={routeLoading ? '…' : t('bubble.route')} onPress={onRoute} />
      <AddToPlannerButton itemType="place" targetId={place.id} title={place.name} compact />
      <View style={styles.pair}>
        {guide && (
          <View style={styles.half}>
            <Button
              variant="secondary"
              label={t(playing ? 'place.audioStopShort' : 'place.audioPlayShort')}
              onPress={toggle}
            />
          </View>
        )}
        {guide && onOpenPage && (
          <View style={styles.half}>
            <Button
              variant="secondary"
              label={t('place.openPage')}
              onPress={() => {
                stop();
                onOpenPage();
              }}
            />
          </View>
        )}
      </View>
      {(onWalks || guide?.url) && (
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
          {guide?.url ? (
            <View style={styles.half}>
              <Button
                variant="secondary"
                label={t('bubble.info')}
                onPress={() => Linking.openURL(guide.url).catch(console.warn)}
              />
            </View>
          ) : null}
        </View>
      )}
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
      title={withoutCity(walk.name)}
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
      <AddToPlannerButton
        itemType="walk"
        targetId={walk.id}
        title={withoutCity(walk.name)}
        compact
      />
    </MapBubble>
  );
}

const categoryName = (category: string | null): string => {
  const key = `bubble.category.${category ?? ''}`;
  return isTranslationKey(key) ? t(key) : (category ?? '');
};

const withoutCity = (name: string): string => name.replace(/^[^:]+ : /, '');

const styles = StyleSheet.create({
  pair: { flexDirection: 'row', gap: spacing.sm },
  half: { flex: 1 },
});
