import type { LngLat, MapRef, PixelPoint } from '@maplibre/maplibre-react-native';

import { readMarkerPress } from './markerPress';

export type MapPress =
  | { kind: 'place'; placeId: string }
  | { kind: 'pile'; clusterId: number; center: LngLat }
  | { kind: 'venue'; venueId: string }
  | { kind: 'walk'; walkId: string };

type Queryable = Pick<MapRef, 'queryRenderedFeatures'>;

export const PLACE_LAYERS = ['poi-icons', 'poi-halo', 'poi-cluster'];
// Drawn by EventVenueLayers: the halo is the part that answers to a tap.
export const EVENT_VENUE_LAYER = 'event-venue-halo';
export const WALK_POINT_LAYERS = ['walk-start', 'walk-end'];
export const WALK_LINE_LAYERS = ['walks-line', 'walks-outline'];
// A finger is wider than the drawn disc: forgive a near miss on the ends of a walk.
const SLOP = 10;

// What a tap on the map is about. Places are drawn above the event venues and the walks, so they
// win where they overlap. Venues are only asked for when their layer is shown.
export async function readMapPress(
  map: Queryable,
  point: PixelPoint,
  { venues = false }: { venues?: boolean } = {},
): Promise<MapPress | null> {
  const places = await map.queryRenderedFeatures(point, { layers: PLACE_LAYERS });
  const marker = readMarkerPress(places);
  if (marker?.kind === 'pile') return marker;
  const placeId = textProperty(places, 'id') ?? (marker?.kind === 'place' ? marker.placeId : null);
  if (placeId) return { kind: 'place', placeId };
  if (venues) {
    const found = await map.queryRenderedFeatures(point, { layers: [EVENT_VENUE_LAYER] });
    const venueId = textProperty(found, 'id');
    if (venueId) return { kind: 'venue', venueId };
  }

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
