import { loadingLayout } from './loadingLayout';

describe('loadingLayout', () => {
  it('uncovers every corner of the screen', () => {
    const { center, reveal } = loadingLayout(390, 844);
    expect(reveal).toBeGreaterThanOrEqual(Math.hypot(center.x, center.y));
  });

  it('keeps the city above the horizon, at the width of the screen', () => {
    const layout = loadingLayout(780, 1688);
    expect(layout.scale).toBe(2);
    expect(layout.cityTop).toBeCloseTo(layout.horizon - 400);
  });

  it('drops the texts when the scene fills a small map', () => {
    expect(loadingLayout(360, 240).compact).toBe(true);
    expect(loadingLayout(360, 640).compact).toBe(false);
  });
});
