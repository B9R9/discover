import { nextClipEvent, triggerRadius, type PlacedClip } from './clipTrigger';
import { routePosition, type LonLat } from './routeOffset';

// ~111 m per 0.001° of latitude.
const north: LonLat[] = [
  [24.94, 60.16],
  [24.94, 60.161],
  [24.94, 60.162],
];

describe('routePosition', () => {
  it('measures along the route and from it', () => {
    const at = routePosition([north], { latitude: 60.1615, longitude: 24.9401 });
    expect(at.offset).toBeGreaterThan(160);
    expect(at.offset).toBeLessThan(170);
    expect(at.away).toBeGreaterThan(4);
    expect(at.away).toBeLessThan(7);
  });

  it('counts pieces one after the other', () => {
    const second: LonLat[] = [
      [24.95, 60.16],
      [24.95, 60.161],
    ];
    const at = routePosition([north, second], { latitude: 60.1605, longitude: 24.95 });
    expect(at.offset).toBeGreaterThan(275);
    expect(at.offset).toBeLessThan(282);
  });
});

describe('nextClipEvent', () => {
  const clips: PlacedClip[] = [
    { id: 'fountain', kind: 'description', offset: 100 },
    { id: 'crossing', kind: 'safety', offset: 150 },
  ];
  const at = (offset: number, accuracy = 5, away = 3) => ({ offset, away, accuracy });
  const none = new Set<string>();

  it('widens the zone with a poor fix, up to 40 m', () => {
    expect(triggerRadius(5)).toBe(20);
    expect(triggerRadius(30)).toBe(30);
    expect(triggerRadius(90)).toBe(40);
  });

  it('announces a crossing before reaching it, and puts it before a description', () => {
    expect(nextClipEvent(clips, at(95), none, none)).toEqual({
      kind: 'notice',
      clip: clips[1],
      meters: 60,
    });
    expect(nextClipEvent(clips, at(95), none, new Set(['crossing']))).toEqual({
      kind: 'play',
      clip: clips[0],
    });
    expect(nextClipEvent(clips, at(140), new Set(['fountain']), none)).toEqual({
      kind: 'play',
      clip: clips[1],
    });
  });

  it('plays nothing far from the route, and nothing on its own with a bad fix', () => {
    expect(nextClipEvent(clips, at(100, 5, 60), none, none)).toBeNull();
    expect(nextClipEvent(clips, at(100, 60), none, none)).toEqual({ kind: 'manual' });
  });
});
