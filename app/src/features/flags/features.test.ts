import { FEATURES, hiddenTabs } from './features';

test('the v1 hides the Cercle and the camera, and keeps the walks and the map', () => {
  expect(FEATURES).toEqual({
    circle: false,
    tripShare: false,
    galleryImport: false,
    tripReminders: false,
    audioRecording: false,
    outings: false,
    camera: false,
    voiceTrials: true,
    personalizedEvents: true,
    monetization: false,
    nativeAds: false,
    travelPlanner: true,
  });
  expect(hiddenTabs()).toEqual(['photo', 'circle']);
});

test('the Cercle tab comes back with its feature', () => {
  expect(hiddenTabs({ ...FEATURES, circle: true })).toEqual(['photo']);
});

test('the camera button comes back with its feature', () => {
  expect(hiddenTabs({ ...FEATURES, camera: true })).toEqual(['circle']);
});
