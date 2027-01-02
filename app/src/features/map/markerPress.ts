import type { LngLat } from '@maplibre/maplibre-react-native';

export type MarkerPress =
  { kind: 'pile'; clusterId: number; center: LngLat } | { kind: 'place'; placeId: string };

// A tap on the discovered-places source hands back raw GeoJSON features: a pile (cluster) carries
// cluster_id, a single marker carries the place id we put in its properties.
export function readMarkerPress(features: GeoJSON.Feature[]): MarkerPress | null {
  const feature = features[0];
  if (!feature || feature.geometry?.type !== 'Point') return null;
  const props: Record<string, unknown> = feature.properties ?? {};
  const [longitude, latitude] = feature.geometry.coordinates;
  if (typeof props.cluster_id === 'number' && longitude !== undefined && latitude !== undefined) {
    return { kind: 'pile', clusterId: props.cluster_id, center: [longitude, latitude] };
  }
  if (typeof props.placeId === 'string') return { kind: 'place', placeId: props.placeId };
  return null;
}
