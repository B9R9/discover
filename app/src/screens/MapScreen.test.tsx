import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { setLanguage } from '@/lib/i18n/language';

import { MapScreen } from './MapScreen';

const mockQuery = jest.fn();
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
      useImperativeHandle(ref, () => ({ fitBounds: jest.fn(), flyTo: jest.fn() }));
      return null;
    },
    Images: () => null,
    Layer: () => null,
    Marker: View,
    GeoJSONSource: ({ id, data }: { id: string; data: unknown }) => (
      <View testID={`source-${id}`} accessibilityValue={{ text: JSON.stringify(data) }} />
    ),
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
const mockVenue = (venueId: string, longitude: number, latitude: number) => ({
  id: venueId,
  venueId,
  kind: 'concert',
  title: venueId,
  description: '',
  placeName: venueId,
  longitude,
  latitude,
  startsAt: new Date(Date.now() + 86_400_000).toISOString(),
  endsAt: null,
});
// One venue on Senate Square, one on Seurasaari.
const mockEvents = [mockVenue('near', 24.9522, 60.1695), mockVenue('far', 24.884, 60.18)];
jest.mock('@/features/events/useCityEvents', () => ({ useCityEvents: () => mockEvents }));
jest.mock('@/features/places/useHeading', () => ({ useHeading: () => null }));
jest.mock('@/features/walks/walkRoutes', () => ({
  walkRoute: async (_db: unknown, steps: unknown) => steps,
}));
jest.mock('@/features/audioWalk/clipsApi', () => ({
  fetchClips: async () => ({ ok: false, error: 'social.error.network' }),
}));
jest.mock('@/components/MapLoading', () => ({ MapLoading: () => null }));
jest.mock('@/components/WalkViewerModal', () => ({ WalkViewerModal: () => null }));

beforeEach(() => setLanguage('fr'));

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
  expect(features('event-venues').map((venue) => venue.properties?.id)).toEqual(['near']);
  const near = features('pois').length;
  expect(near).toBeGreaterThan(0);
  expect(near).toBeLessThan(allPlaces);
  expect(screen.getByText(new RegExp(`${near + 1} lieux autour`))).toBeTruthy();
  expect(screen.getAllByLabelText(/^Récit \d/)).toHaveLength(4);
  expect(screen.getByRole('button', { name: 'ÉCOUTER' })).toBeTruthy();

  await fireEvent.press(screen.getByRole('button', { name: 'TERMINER' }));
  expect(lines()).toHaveLength(allWalks);
  expect(features('pois')).toHaveLength(allPlaces);
  expect(screen.queryAllByLabelText(/^Récit \d/)).toHaveLength(0);
});
