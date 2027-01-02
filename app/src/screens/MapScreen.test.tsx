import type { ReactNode, Ref } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { setLanguage } from '@/lib/i18n/language';

import { MapScreen } from './MapScreen';

const mockQuery = jest.fn();
const mockGetClusterExpansionZoom = jest.fn();
const mockFlyTo = jest.fn();
jest.mock('@maplibre/maplibre-react-native', () => {
  const { useImperativeHandle } = jest.requireActual('react');
  const { View } = jest.requireActual('react-native');
  return {
    Map: ({ ref, children, onPress }: Record<string, never>) => {
      useImperativeHandle(ref, () => ({ queryRenderedFeatures: mockQuery }));
      return (
        <View testID="map" onPress={onPress}>
          {children}
        </View>
      );
    },
    Camera: ({ ref }: Record<string, never>) => {
      useImperativeHandle(ref, () => ({ fitBounds: jest.fn(), flyTo: mockFlyTo }));
      return null;
    },
    Images: () => null,
    Layer: () => null,
    Marker: View,
    GeoJSONSource: ({
      ref,
      id,
      data,
      children,
    }: {
      ref?: Ref<unknown>;
      id: string;
      data: unknown;
      children?: ReactNode;
    }) => {
      useImperativeHandle(ref, () => ({
        getClusterExpansionZoom: mockGetClusterExpansionZoom,
      }));
      return (
        <View testID={`source-${id}`} accessibilityValue={{ text: JSON.stringify(data) }}>
          {children}
        </View>
      );
    },
  };
});
jest.mock('expo-sqlite', () => {
  const db = {};
  return { useSQLiteContext: () => db };
});
jest.mock('expo-location', () => ({
  requestForegroundPermissionsAsync: async () => ({ granted: false }),
}));
jest.mock('@/features/location/useGPSTracking', () => ({
  useGPSTracking: () => ({ position: null }),
}));
jest.mock('@/features/places/useHeading', () => ({ useHeading: () => null }));
jest.mock('@/features/walks/walkRoutes', () => ({
  walkRoute: async (_db: unknown, steps: unknown) => steps,
}));
jest.mock('@/features/audioWalk/clipsApi', () => ({
  fetchClips: async () => ({ ok: false, error: 'social.error.network' }),
}));
jest.mock('@/components/MapLoading', () => ({ MapLoading: () => null }));
jest.mock('@/components/WalkViewerModal', () => ({ WalkViewerModal: () => null }));

beforeEach(() => {
  setLanguage('fr');
  mockQuery.mockReset();
  mockGetClusterExpansionZoom.mockReset();
  mockFlyTo.mockReset();
});

function features(id: string): GeoJSON.Feature[] {
  const source = screen.getByTestId(`source-${id}`);
  return (JSON.parse(source.props.accessibilityValue.text) as GeoJSON.FeatureCollection).features;
}
const lines = () => features('walks').filter((feature) => feature.properties?.kind === 'line');

async function tapWalk(walkId: string) {
  mockQuery.mockImplementation(async (_where, { layers }: { layers: string[] }) =>
    layers.includes('walks-line') ? [{ properties: { id: walkId } }] : [],
  );
  await act(async () => {
    await fireEvent(screen.getByTestId('map'), 'press', { nativeEvent: { point: [10, 10] } });
  });
}

test('a walk that is on hides the other walks and the places far from it, until it ends', async () => {
  await render(<MapScreen />);
  await act(async () => {});
  const [allWalks, allPlaces] = [lines().length, features('pois').length];
  expect(allWalks).toBeGreaterThan(1);

  // Helsinki centre, an audio walk.
  await tapWalk('walk-1');
  await fireEvent.press(screen.getByRole('button', { name: 'COMMENCER LA BALADE' }));
  expect(lines().map((line) => line.properties?.id)).toEqual(['walk-1']);
  const near = features('pois').length;
  expect(near).toBeGreaterThan(0);
  expect(near).toBeLessThan(allPlaces);
  expect(screen.getByText(new RegExp(`${near} lieux autour`))).toBeTruthy();
  expect(screen.getAllByLabelText(/^Récit \d/)).toHaveLength(4);
  expect(screen.getByRole('button', { name: 'ÉCOUTER' })).toBeTruthy();

  await fireEvent.press(screen.getByRole('button', { name: 'TERMINER' }));
  expect(lines()).toHaveLength(allWalks);
  expect(features('pois')).toHaveLength(allPlaces);
  expect(screen.queryAllByLabelText(/^Récit \d/)).toHaveLength(0);
});

test('tapping a POI group zooms to its expansion instead of selecting a place', async () => {
  mockGetClusterExpansionZoom.mockResolvedValue(14);
  mockQuery.mockImplementation(async (_where, { layers }: { layers: string[] }) =>
    layers.includes('poi-cluster')
      ? [
          {
            type: 'Feature',
            properties: { cluster_id: 7, point_count: 25 },
            geometry: { type: 'Point', coordinates: [24.94, 60.17] },
          },
        ]
      : [],
  );
  await render(<MapScreen />);

  await act(async () => {
    await fireEvent(screen.getByTestId('map'), 'press', { nativeEvent: { point: [10, 10] } });
  });

  expect(mockGetClusterExpansionZoom).toHaveBeenCalledWith(7);
  expect(mockFlyTo).toHaveBeenCalledWith({
    center: [24.94, 60.17],
    zoom: 14,
    duration: 300,
  });
});
