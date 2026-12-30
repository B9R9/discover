import type { MapRef, PixelPoint } from '@maplibre/maplibre-react-native';

export type MapPress = { kind: 'place'; placeId: string } | { kind: 'walk'; walkId: string };

type Queryable = Pick<MapRef, 'queryRenderedFeatures'>;

export const PLACE_LAYERS = ['poi-icons', 'poi-halo'];
export const WALK_POINT_LAYERS = ['walk-start', 'walk-end'];
export const WALK_LINE_LAYERS = ['walks-line', 'walks-outline'];
// A finger is wider than the drawn disc: forgive a near miss on the ends of a walk.
const SLOP = 10;

// What a tap on the map is about. Places are drawn above the walks, so they win where both overlap.
export async function readMapPress(map: Queryable, point: PixelPoint): Promise<MapPress | null> {
  const places = await map.queryRenderedFeatures(point, { layers: PLACE_LAYERS });
  const placeId = textProperty(places, 'id');
  if (placeId) return { kind: 'place', placeId };

  const [x, y] = point;
  const ends = await map.queryRenderedFeatures(
    [
      [x - SLOP, y - SLOP],
      [x + SLOP, y + SLOP],
    ],
    { layers: WALK_POINT_LAYERS },
  );
  const lines = await map.queryRenderedFeatures(point, { layers: WALK_LINE_LAYERS });
  const walkId = textProperty(ends, 'walkId') ?? textProperty(lines, 'id');
  return walkId ? { kind: 'walk', walkId } : null;
}

function textProperty(features: GeoJSON.Feature[], name: string): string | null {
  const value: unknown = features[0]?.properties?.[name];
  return typeof value === 'string' ? value : null;
}
