// The loading scene is drawn for a 390 x 844 screen; it scales with the width.
const DESIGN_WIDTH = 390;
const CITY_HEIGHT = 200;
const CITY_BOTTOM = 0.605;
// Below this height (a map inside a page) only the city and the mist fit.
const COMPACT_HEIGHT = 480;

export interface LoadingLayout {
  scale: number;
  horizon: number;
  cityTop: number;
  center: { x: number; y: number };
  // Radius of the circle that uncovers the whole screen from its center.
  reveal: number;
  compact: boolean;
}

export function loadingLayout(width: number, height: number): LoadingLayout {
  const scale = width / DESIGN_WIDTH;
  const horizon = height * CITY_BOTTOM;
  const center = { x: width / 2, y: height / 2 };
  return {
    scale,
    horizon,
    cityTop: horizon - CITY_HEIGHT * scale,
    center,
    reveal: Math.ceil(Math.hypot(center.x, center.y)),
    compact: height < COMPACT_HEIGHT,
  };
}
