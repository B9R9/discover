import { useEffect, useMemo, useState } from 'react';
import { Image, type LayoutChangeEvent, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { t } from '@/lib/i18n/t';
import { loadingLayout } from '@/lib/loadingLayout';
import { brand, fonts, motion, spacing, type BrandScene } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

import { LoadingMistBar, MIST_BARS } from './LoadingMist';

const IMAGES = {
  light: {
    city: require('../../assets/images/city-light.png') as number,
    logotype: require('../../assets/images/logotype-light.png') as number,
  },
  dark: {
    city: require('../../assets/images/city-dark.png') as number,
    logotype: require('../../assets/images/logotype-dark.png') as number,
  },
};
const CLEAR_DELAY = 550;
const DRIFT_MS = 2800;
const SUN = 172;

// A town coming out of the mist, then the name. `intro` plays it once, for the launch;
// without it the scene is already clear and only the mist drifts while something loads.
export function LoadingScene({ intro = false }: { intro?: boolean }) {
  const { scheme } = useTheme();
  const scene = brand[scheme];
  const styles = useMemo(() => createStyles(scene), [scene]);
  const reducedMotion = useReducedMotion();
  const still = reducedMotion || !intro;
  const clear = useSharedValue(still ? 1 : 0);
  const drift = useSharedValue(0.5);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const { scale, horizon, cityTop, compact } = loadingLayout(size.width, size.height);

  useEffect(() => {
    if (!still) {
      const timing = { duration: motion.fog, easing: Easing.out(Easing.cubic) };
      clear.value = withDelay(CLEAR_DELAY, withTiming(1, timing));
    }
    if (!reducedMotion) {
      const timing = { duration: DRIFT_MS, easing: Easing.inOut(Easing.sin) };
      drift.value = withRepeat(withTiming(1, timing), -1, true);
    }
  }, [clear, drift, reducedMotion, still]);

  const sun = useAnimatedStyle(() => ({
    transform: [{ translateY: interpolate(clear.value, [0, 1], [100 * scale, 0]) }],
  }));
  const word = useAnimatedStyle(() => ({
    opacity: interpolate(clear.value, [0.3, 0.8], [0, 1], 'clamp'),
    transform: [{ translateY: interpolate(clear.value, [0.3, 0.8], [14, 0], 'clamp') }],
  }));
  const texts = useAnimatedStyle(() => ({
    opacity: interpolate(clear.value, [0.8, 1], [0, 1], 'clamp'),
  }));

  const onLayout = (e: LayoutChangeEvent) => setSize(e.nativeEvent.layout);
  const images = IMAGES[scheme];
  const sunSize = SUN * scale;

  return (
    <View
      style={styles.root}
      onLayout={onLayout}
      accessible
      accessibilityLiveRegion="polite"
      accessibilityLabel={t('loading.maps')}
    >
      {size.width > 0 && (
        <>
          <Animated.View
            style={[
              styles.sun,
              {
                left: 176 * scale,
                top: cityTop - 88 * scale,
                width: sunSize,
                height: sunSize,
                borderRadius: sunSize / 2,
              },
              sun,
            ]}
          />
          <Image
            source={images.city}
            style={[styles.city, { top: cityTop, width: size.width, height: 200 * scale }]}
          />
          <View style={[styles.ground, { top: horizon - 2 }]} />
          {MIST_BARS.map((bar) => (
            <LoadingMistBar
              key={`${bar.x}:${bar.y}`}
              {...{ bar, clear, drift, scale, horizon }}
              color={scene.mist}
            />
          ))}
          {!compact && (
            <View style={[styles.words, { top: horizon + 60 * scale }]}>
              <Animated.View style={word}>
                <Image
                  source={images.logotype}
                  style={{ width: 260 * scale, height: 66 * scale }}
                />
              </Animated.View>
              <Animated.View style={texts}>
                <Text style={styles.tagline}>{t('loading.tagline')}</Text>
              </Animated.View>
            </View>
          )}
          <Animated.Text style={[styles.footer, texts]}>{t('loading.maps')}</Animated.Text>
        </>
      )}
    </View>
  );
}

const createStyles = (c: BrandScene) =>
  StyleSheet.create({
    root: { ...StyleSheet.absoluteFill, backgroundColor: c.sky, overflow: 'hidden' },
    sun: { position: 'absolute', backgroundColor: c.sun },
    city: { position: 'absolute', left: 0 },
    ground: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: c.mist },
    words: {
      position: 'absolute',
      left: spacing.lg,
      right: spacing.lg,
      alignItems: 'center',
      gap: spacing.xl,
    },
    tagline: { fontFamily: fonts.hand, fontSize: 27, color: c.text, textAlign: 'center' },
    footer: {
      position: 'absolute',
      left: spacing.lg,
      right: spacing.lg,
      bottom: spacing.xxl,
      fontFamily: fonts.bodyMedium,
      fontSize: 14,
      color: c.muted,
      textAlign: 'center',
    },
  });
