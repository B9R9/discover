import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';
import { Image, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { loadingLayout } from '@/lib/loadingLayout';
import { brand, motion } from '@/theme/tokens';

import { LoadingScene } from './LoadingScene';

const splashIcon = require('../../assets/images/splash-icon.png') as number;
const REVEAL_DELAY = 150;
const FADE_MS = 300;
// Same width as `imageWidth` in app.json, so the native splash hands over without a jump.
const LOGO = 200;
// A zero scale cannot be inverted for the content of the circle.
const CLOSED = 0.01;

// First seconds of the app: starts as a copy of the native splash, then a circle opens on the
// loading scene, and everything fades out over the app that got ready below.
export function LaunchOverlay() {
  const { width, height } = useWindowDimensions();
  const reducedMotion = useReducedMotion();
  const { center, reveal } = loadingLayout(width, height);
  const open = useSharedValue(reducedMotion ? 1 : 0);
  const shown = useSharedValue(1);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!reducedMotion) {
      const timing = { duration: motion.fog, easing: Easing.inOut(Easing.quad) };
      open.value = withDelay(REVEAL_DELAY, withTiming(1, timing));
    }
    // With reduced motion the default would skip the delay and hide the scene at once.
    const always = ReduceMotion.Never;
    shown.value = withDelay(
      motion.splash - FADE_MS,
      withTiming(0, { duration: FADE_MS, reduceMotion: always }),
      always,
    );
    // A plain timer, so a stalled animation can never leave the app covered.
    const timer = setTimeout(() => setDone(true), motion.splash);
    return () => clearTimeout(timer);
  }, [open, reducedMotion, shown]);

  const overlay = useAnimatedStyle(() => ({ opacity: shown.value }));
  const logo = useAnimatedStyle(() => ({
    opacity: interpolate(open.value, [0, 0.25], [1, 0], 'clamp'),
  }));
  const circle = useAnimatedStyle(() => ({
    opacity: open.value > 0 ? 1 : 0,
    transform: [{ scale: interpolate(open.value, [0, 1], [CLOSED, 1]) }],
  }));
  // Undoes the scale of the circle: it works as a window, the scene itself does not grow.
  const content = useAnimatedStyle(() => ({
    transform: [{ scale: 1 / interpolate(open.value, [0, 1], [CLOSED, 1]) }],
  }));

  if (done) return null;
  const place = { left: center.x - reveal, top: center.y - reveal };
  const disc = { width: reveal * 2, height: reveal * 2 };
  return (
    <Animated.View
      style={[styles.cover, overlay]}
      onLayout={() => SplashScreen.hideAsync().catch(() => undefined)}
    >
      <Animated.View style={[styles.circle, place, disc, { borderRadius: reveal }, circle]}>
        <Animated.View style={[disc, content]}>
          <View style={[styles.scene, { left: -place.left, top: -place.top, width, height }]}>
            <LoadingScene intro />
          </View>
        </Animated.View>
      </Animated.View>
      <Animated.View
        style={[styles.logo, { left: center.x - LOGO / 2, top: center.y - LOGO / 2 }, logo]}
        pointerEvents="none"
      >
        <Image source={splashIcon} style={styles.logoImage} />
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  cover: { ...StyleSheet.absoluteFill, backgroundColor: brand.cover, overflow: 'hidden' },
  circle: { position: 'absolute', overflow: 'hidden' },
  scene: { position: 'absolute' },
  logo: { position: 'absolute' },
  logoImage: { width: LOGO, height: LOGO },
});
