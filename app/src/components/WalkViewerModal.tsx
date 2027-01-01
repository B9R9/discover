import type { SharedWalk } from '@discover/shared';
import { useMemo, useState } from 'react';
import { Modal, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useWalkClips } from '@/features/audioWalk/useWalkClips';
import { useLivePosition } from '@/features/location/useLivePosition';
import { formatDistance, formatWalkDuration } from '@/lib/format';
import { t } from '@/lib/i18n/t';
import { fonts, spacing, type ThemeColors } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

import { AudioGuidePanel } from './AudioGuidePanel';
import { Button } from './Button';
import { FilterChip } from './FilterChip';
import { WalkMap } from './WalkMap';

// A published walk on the map, read only.
export function WalkViewerModal({
  walk,
  onClose,
}: {
  walk: SharedWalk | null;
  onClose: () => void;
}) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [follow, setFollow] = useState(false);
  function close() {
    setFollow(false);
    onClose();
  }
  const clips = useWalkClips(walk);
  const live = useLivePosition(walk !== null);
  const position = live
    ? ([live.coords.longitude, live.coords.latitude] as [number, number])
    : null;
  return (
    <Modal visible={walk !== null} animationType="slide" onRequestClose={close}>
      <SafeAreaView style={styles.screen}>
        {walk && (
          <>
            <View style={styles.header}>
              <View style={styles.titles}>
                <Text style={styles.title} accessibilityRole="header">
                  {walk.name}
                </Text>
                <Text style={styles.meta}>
                  {t('walks.stats', {
                    distance: formatDistance(walk.distanceMeters),
                    duration: formatWalkDuration(walk.durationSeconds),
                  })}
                </Text>
              </View>
              <Button label={t('walks.close')} variant="secondary" onPress={close} />
            </View>
            <WalkMap
              pieces={walk.pieces}
              // An audio walk shows where its clips are and nothing else: its other steps only shape the route.
              stops={clips.length > 0 ? [] : walk.stops.map((stop) => stop.position)}
              clips={clips}
              position={position}
              follow={follow}
            />
            <AudioGuidePanel key={walk.id} walk={walk} clips={clips} fix={live} />
            {position && (
              <View style={styles.footer}>
                <FilterChip
                  label={t('walks.follow')}
                  selected={follow}
                  onPress={() => setFollow(!follow)}
                />
              </View>
            )}
          </>
        )}
      </SafeAreaView>
    </Modal>
  );
}

const createStyles = (c: ThemeColors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.paper },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: spacing.md,
      padding: spacing.lg,
    },
    titles: { flexShrink: 1 },
    footer: { padding: spacing.lg, alignItems: 'flex-start' },
    title: { fontFamily: fonts.title, fontSize: 22, lineHeight: 28, color: c.ink },
    meta: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: c.muted },
  });
