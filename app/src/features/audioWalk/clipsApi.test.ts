import { parseClips } from './clipsApi';

jest.mock('@/features/social/apiClient', () => ({ call: jest.fn(), toResult: jest.fn() }));
jest.mock('expo-file-system', () => ({ File: jest.fn() }));

const clip = {
  id: 'c1',
  kind: 'safety',
  safetyTags: ['crossing'],
  position: [24.95, 60.16],
  accuracyMeters: 8,
  durationMs: 12000,
  transcript: 'Passage piéton sans feu.',
  audioUrl: 'https://storage.test/read/c1.m4a',
  mine: false,
};

test('reads the clips of a walk and refuses anything unexpected', () => {
  expect(parseClips({ clips: [clip] })).toEqual([clip]);
  expect(parseClips({ clips: [{ ...clip, kind: 'music' }] })).toBeNull();
  expect(parseClips({ clips: [{ ...clip, safetyTags: ['lava'] }] })).toBeNull();
  expect(parseClips({})).toBeNull();
});
