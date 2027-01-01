import { StyleSheet } from 'react-native';
import Animated, { interpolate, useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

const DRIFT = 6;
const LEAVE = 420;

// In the 390 px wide design. `y` is measured from the horizon, `side` is the way the bar drifts.
// A bar that `stays` remains at the foot of the city, the others leave when the city appears.
export interface MistBar {
  x: number;
  y: number;
  width: number;
  side: 1 | -1;
  stays: boolean;
}

export const MIST_BARS: readonly MistBar[] = [
  { x: -80, y: -94, width: 240, side: -1, stays: false },
  { x: 200, y: -72, width: 260, side: 1, stays: false },
  { x: 90, y: -132, width: 240, side: 1, stays: false },
  { x: -60, y: -34, width: 210, side: -1, stays: true },
  { x: 190, y: -17, width: 260, side: 1, stays: true },
];

const BAR_HEIGHT = 36;

type Props = {
  bar: MistBar;
  clear: SharedValue<number>;
  drift: SharedValue<number>;
  scale: number;
  horizon: number;
  color: string;
};

export function LoadingMistBar({ bar, clear, drift, scale, horizon, color }: Props) {
  const move = useAnimatedStyle(() => {
    const away = bar.stays ? 0 : clear.value * LEAVE;
    const sway = interpolate(drift.value, [0, 1], [-DRIFT, DRIFT]);
    return { transform: [{ translateX: bar.side * (away + sway) * scale }] };
  });
  return (
    <Animated.View
      style={[
        styles.bar,
        {
          left: bar.x * scale,
          top: horizon + bar.y * scale,
          width: bar.width * scale,
          height: BAR_HEIGHT * scale,
          borderRadius: (BAR_HEIGHT * scale) / 2,
          backgroundColor: color,
        },
        move,
      ]}
    />
  );
}

const styles = StyleSheet.create({ bar: { position: 'absolute' } });
