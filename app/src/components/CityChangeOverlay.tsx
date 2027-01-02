import { useEffect } from 'react';
import { Image, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { CITIES, type City } from '@/features/city/cities';
import { applyCityChange, endCityChange, useNextCity } from '@/features/city/cityChange';
import { SKYLINES } from '@/features/city/skylines';
import { t } from '@/lib/i18n/t';
import { brand, fonts, motion, spacing } from '@/theme/tokens';

import { LoadingMistBar, type MistBar } from './LoadingMist';

const FADE_MS = 500;
const DESIGN_WIDTH = 390;
const PICTURE_RATIO = 1020 / 1260;
const QUAY = 600 / 1020;
const PICTURE_TOP = 0.22;

const BARS: readonly MistBar[] = [
  { x: -90, y: -150, width: 270, side: -1, stays: false },
  { x: 150, y: -112, width: 300, side: 1, stays: false },
  { x: -50, y: -74, width: 290, side: -1, stays: false },
  { x: 180, y: -40, width: 270, side: 1, stays: false },
];

// Covers the app while it moves to another city, with the picture of that city.
export function CityChangeOverlay() {
  const next = useNextCity();
  return next && <CityScreen key={next} city={CITIES[next]} />;
}

function CityScreen({ city }: { city: City }) {
  const { width, height } = useWindowDimensions();
  const reducedMotion = useReducedMotion();
  const shown = useSharedValue(0);
  const clear = useSharedValue(reducedMotion ? 1 : 0);
  const still = useSharedValue(0.5);

  useEffect(() => {
    // The fades also time the screen, so reduced motion keeps them; only the mist stops moving.
    const reduceMotion = ReduceMotion.Never;
    const fade = { duration: FADE_MS, reduceMotion };
    const hold = motion.city - 2 * FADE_MS;
    shown.value = withSequence(
      reduceMotion,
      withTiming(1, fade),
      withDelay(hold, withTiming(0, fade), reduceMotion),
    );
    if (!reducedMotion) {
      const timing = { duration: 2 * motion.fog, easing: Easing.inOut(Easing.quad) };
      clear.value = withDelay(FADE_MS / 2, withTiming(1, timing));
    }
    // Plain timers, so a stalled animation can never leave the app covered.
    const covered = setTimeout(applyCityChange, FADE_MS);
    const over = setTimeout(endCityChange, motion.city);
    return () => {
      clearTimeout(covered);
      clearTimeout(over);
    };
  }, [clear, reducedMotion, shown]);

  const screen = useAnimatedStyle(() => ({ opacity: shown.value }));
  const words = useAnimatedStyle(() => ({
    opacity: interpolate(clear.value, [0.1, 0.5], [0, 1], 'clamp'),
    transform: [{ translateY: interpolate(clear.value, [0.1, 0.5], [14, 0], 'clamp') }],
  }));

  const pictureHeight = width * PICTURE_RATIO;
  const top = height * PICTURE_TOP;
  const horizon = top + pictureHeight * QUAY;
  const skyline = SKYLINES[city.id];
  return (
    <Animated.View
      style={[styles.cover, screen]}
      accessible
      accessibilityLiveRegion="assertive"
      accessibilityLabel={`${city.name}, ${t(city.country)}`}
    >
      <View style={[styles.water, { top: horizon + spacing.xl }]} />
      {skyline && <Image source={skyline} style={{ top, width, height: pictureHeight }} />}
      {BARS.map((bar) => (
        <LoadingMistBar
          key={bar.y}
          {...{ bar, clear, horizon }}
          drift={still}
          scale={width / DESIGN_WIDTH}
          color={brand.city.text}
        />
      ))}
      <Animated.View style={[styles.words, { top: top + pictureHeight + spacing.xl }, words]}>
        <Text style={styles.name}>{city.name}</Text>
        <Text style={styles.country}>{t(city.country)}</Text>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  cover: { ...StyleSheet.absoluteFill, backgroundColor: brand.city.sky, overflow: 'hidden' },
  water: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: brand.city.water,
  },
  words: { position: 'absolute', left: spacing.lg, right: spacing.lg, alignItems: 'center' },
  name: { fontFamily: fonts.title, fontSize: 52, lineHeight: 60, color: brand.city.text },
  country: { fontFamily: fonts.hand, fontSize: 27, color: brand.city.text },
});
