import { FEATURES, hiddenTabs } from './features';

test('the v1 hides the Cercle and keeps the walks, the map and the photo', () => {
  expect(FEATURES).toEqual({
    circle: false,
    tripShare: false,
    galleryImport: false,
    tripReminders: false,
    audioRecording: false,
    outings: false,
  });
  expect(hiddenTabs()).toEqual(['circle']);
});

test('the Cercle tab comes back with its feature', () => {
  expect(hiddenTabs({ ...FEATURES, circle: true })).toEqual([]);
});
