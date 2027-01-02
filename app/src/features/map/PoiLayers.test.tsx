import { render, screen } from '@testing-library/react-native';

import { colors } from '@/theme/tokens';

import {
  CITY_CLUSTER_MIN_POINTS,
  POI_CLUSTER_MAX_ZOOM,
  POI_CLUSTER_RADIUS,
  PoiLayers,
} from './PoiLayers';

jest.mock('@maplibre/maplibre-react-native', () => {
  const { View } = jest.requireActual('react-native');
  return {
    GeoJSONSource: ({ id, data, children, ...props }: Record<string, unknown>) => (
      <View
        testID={`source-${String(id)}`}
        accessibilityValue={{
          text: JSON.stringify({ data, cluster: props.cluster, ...props }),
        }}
      >
        {children as React.ReactNode}
      </View>
    ),
    Layer: ({ id, filter, layout, paint }: Record<string, unknown>) => (
      <View
        testID={String(id)}
        accessibilityValue={{ text: JSON.stringify({ filter, layout, paint }) }}
      />
    ),
  };
});

const data: GeoJSON.FeatureCollection = { type: 'FeatureCollection', features: [] };

function renderedProps(testID: string): Record<string, unknown> {
  const value = screen.getByTestId(testID).props.accessibilityValue.text;
  return JSON.parse(value) as Record<string, unknown>;
}

test('groups nearby POIs and keeps numeric counts without a city marker', async () => {
  await render(<PoiLayers data={data} colors={colors} />);

  expect(renderedProps('source-pois')).toMatchObject({
    cluster: true,
    clusterRadius: POI_CLUSTER_RADIUS,
    clusterMaxZoom: POI_CLUSTER_MAX_ZOOM,
  });
  expect(POI_CLUSTER_RADIUS).toBe(48);
  expect(POI_CLUSTER_MAX_ZOOM).toBe(15);
  expect(CITY_CLUSTER_MIN_POINTS).toBe(20);

  expect(renderedProps('poi-cluster').filter).toEqual(['has', 'point_count']);
  expect(renderedProps('poi-cluster-count').filter).toEqual(['has', 'point_count']);
  expect(renderedProps('poi-cluster-count').layout).toMatchObject({
    'text-field': ['get', 'point_count_abbreviated'],
  });
  expect(screen.queryByTestId('poi-city-marker')).toBeNull();

  expect(renderedProps('poi-halo').filter).toEqual(['!', ['has', 'point_count']]);
  expect(renderedProps('poi-icons').filter).toEqual(['!', ['has', 'point_count']]);
});
