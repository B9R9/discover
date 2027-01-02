import { readMarkerPress } from './markerPress';

function point(properties: Record<string, unknown>): GeoJSON.Feature {
  return { type: 'Feature', properties, geometry: { type: 'Point', coordinates: [24.94, 60.17] } };
}

describe('readMarkerPress', () => {
  it('reads a pile with its center', () => {
    expect(readMarkerPress([point({ cluster: true, cluster_id: 7, point_count: 3 })])).toEqual({
      kind: 'pile',
      clusterId: 7,
      center: [24.94, 60.17],
    });
  });

  it('reads a single place', () => {
    expect(readMarkerPress([point({ placeId: 'osm:1', selected: false })])).toEqual({
      kind: 'place',
      placeId: 'osm:1',
    });
  });

  it('ignores an empty, unknown or geometry-less tap', () => {
    expect(readMarkerPress([])).toBeNull();
    expect(readMarkerPress([point({})])).toBeNull();
    expect(
      readMarkerPress([
        {
          type: 'Feature',
          properties: { cluster_id: 7 },
          geometry: null,
        } as unknown as GeoJSON.Feature,
      ]),
    ).toBeNull();
  });
});
