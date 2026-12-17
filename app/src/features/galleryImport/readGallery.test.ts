import { readAccuracy } from './readGallery';

jest.mock('expo-media-library', () => ({}));

test('reads the GPS accuracy from numbers and EXIF rationals', () => {
  expect(readAccuracy({ GPSHPositioningError: 12.5 })).toBe(12.5);
  expect(readAccuracy({ GPSHPositioningError: '35/2' })).toBe(17.5);
  expect(readAccuracy({ GPSHPositioningError: 'n/a' })).toBeNull();
  expect(readAccuracy({})).toBeNull();
});
