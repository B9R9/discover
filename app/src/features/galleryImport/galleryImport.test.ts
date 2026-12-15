import type { GalleryPhoto } from './galleryPhoto';
import { groupPhotos } from './photoGroups';
import { classifyPositions } from './photoPosition';
import { matchPlace } from './placeMatch';

const KAUPPATORI = { latitude: 60.1675, longitude: 24.9525 };
const MINUTE = 60_000;
const insideHelsinki = ({ latitude }: { latitude: number }) => latitude > 60 && latitude < 60.4;

// ~11 m per 0.0001° of latitude.
function photo(id: string, minutes: number, dLat = 0, accuracy: number | null = 10): GalleryPhoto {
  return {
    assetId: id,
    takenAt: minutes * MINUTE,
    position: { latitude: KAUPPATORI.latitude + dLat, longitude: KAUPPATORI.longitude },
    accuracyMeters: accuracy,
  };
}

describe('classifyPositions', () => {
  it('sorts photos into ok, missing, doubtful and outside', () => {
    const photos = [
      photo('ok', 0),
      { ...photo('none', 1), position: null },
      { ...photo('zero', 2), position: { latitude: 0, longitude: 0 } },
      photo('blurry', 3, 0, 250),
      { ...photo('tallinn', 4), position: { latitude: 59.437, longitude: 24.7536 } },
    ];
    expect(classifyPositions(photos, insideHelsinki)).toEqual([
      'ok',
      'missing',
      'doubtful',
      'doubtful',
      // Last photo: no next neighbour, so it can't be an isolated jump.
      'outside',
    ]);
  });

  it('keeps a far photo that is not an isolated jump', () => {
    const photos = [
      photo('a', 0),
      { ...photo('tallinn', 600), position: { latitude: 59.437, longitude: 24.75 } },
    ];
    expect(classifyPositions(photos, insideHelsinki)).toEqual(['ok', 'outside']);
  });
});

describe('groupPhotos', () => {
  it('chains photos within 100 m and 2 h', () => {
    // a-b 55 m apart, b-c 55 m apart: one group even though a-c is 110 m.
    const groups = groupPhotos([photo('c', 20, 0.001), photo('a', 0), photo('b', 10, 0.0005)]);
    expect(groups).toHaveLength(1);
    expect(groups[0]!.photos.map((p) => p.assetId)).toEqual(['a', 'b', 'c']);
    expect(groups[0]!.startsAt).toBe(0);
    expect(groups[0]!.endsAt).toBe(20 * MINUTE);
  });

  it('splits on distance, on time, and drops photos without position', () => {
    const groups = groupPhotos([
      photo('a', 0),
      photo('far', 5, 0.01),
      photo('later', 200),
      { ...photo('none', 1), position: null },
    ]);
    expect(groups.map((g) => g.photos.map((p) => p.assetId))).toEqual([['a'], ['far'], ['later']]);
  });
});

describe('matchPlace', () => {
  const at = (id: string, dLat: number) => ({
    id,
    position: { latitude: KAUPPATORI.latitude + dLat, longitude: KAUPPATORI.longitude },
  });

  it('picks the nearest place within 75 m and lists alternatives within 150 m', () => {
    const places = [at('far', 0.003), at('alt', 0.001), at('near', 0.0003), at('alt2', 0.0012)];
    expect(matchPlace(KAUPPATORI, places)).toEqual({
      placeId: 'near',
      alternatives: ['alt', 'alt2'],
    });
  });

  it('proposes no place when nothing is within 75 m', () => {
    expect(matchPlace(KAUPPATORI, [at('alt', 0.001)])).toEqual({
      placeId: null,
      alternatives: ['alt'],
    });
  });
});
