import { Marker } from '@maplibre/maplibre-react-native';
import { StyleSheet, Text, View } from 'react-native';

import { clipTitle, type RoutedClip } from '@/features/audioWalk/useWalkClips';
import { t } from '@/lib/i18n/t';
import { fonts, radius } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

// Where each clip of an audio walk is heard, with the number it has in the audio panel. To put inside a Map.
// Views and not a text layer: the OSM raster style has no glyphs, a text layer would draw nothing.
export function AudioStops({
  clips,
  onPress,
}: {
  clips: readonly RoutedClip[];
  onPress?: () => void;
}) {
  const { colors } = useTheme();
  return clips.map(({ clip }, i) => (
    <Marker key={clip.id} id={`audio-${clip.id}`} lngLat={clip.position} onPress={onPress}>
      <View
        accessible
        accessibilityLabel={t('audioWalk.point', { index: i + 1, name: clipTitle(clip) })}
        style={[styles.disc, { backgroundColor: colors.stamp, borderColor: colors.onStamp }]}
      >
        <Text style={[styles.number, { color: colors.onStamp }]}>{i + 1}</Text>
      </View>
    </Marker>
  ));
}

const styles = StyleSheet.create({
  disc: {
    width: 28,
    height: 28,
    borderRadius: radius.round,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  number: { fontFamily: fonts.bodyBold, fontSize: 14, lineHeight: 18 },
});
