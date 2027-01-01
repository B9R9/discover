import { render, screen } from '@testing-library/react-native';

import { CITIES } from '@/features/city/cities';
import { getSharedWalks } from '@/features/demo/demoWalks';
import { hasScenes } from '@/features/audioWalk/scenes';
import { setLanguage } from '@/lib/i18n/language';

import { WalkViewerModal } from './WalkViewerModal';

jest.mock('@maplibre/maplibre-react-native', () => {
  const { View } = jest.requireActual('react-native');
  return {
    Map: View,
    Camera: () => null,
    Layer: () => null,
    Marker: View,
    GeoJSONSource: ({ id, data }: { id: string; data: unknown }) => (
      <View testID={`source-${id}`} accessibilityValue={{ text: JSON.stringify(data) }} />
    ),
  };
});
jest.mock('expo-audio', () => ({ RecordingPresets: {} }));
jest.mock('expo-speech', () => ({}));
jest.mock('./MapLoading', () => ({ MapLoading: () => null }));
jest.mock('@/features/location/useLivePosition', () => ({ useLivePosition: () => null }));
jest.mock('@/features/audioWalk/clipsApi', () => ({
  fetchClips: async () => ({ ok: false, error: 'social.error.network' }),
}));

beforeEach(() => setLanguage('fr'));

const walks = getSharedWalks(CITIES.helsinki);

function plainSteps(): number {
  const source = screen.getByTestId('source-walk', { includeHiddenElements: true });
  const data = JSON.parse(source.props.accessibilityValue.text) as GeoJSON.FeatureCollection;
  return data.features.filter((feature) => feature.properties?.kind === 'stop').length;
}

test('an audio walk shows one numbered disc per story and no other step', async () => {
  const walk = walks.find((w) => hasScenes(w) && w.stops.length > 4)!;
  await render(<WalkViewerModal walk={walk} onClose={jest.fn()} />);
  expect(screen.getByText('Balade audio · 4 extraits')).toBeTruthy();
  expect(screen.getAllByLabelText(/^Récit \d/)).toHaveLength(4);
  expect(screen.getByLabelText('Récit 1 : Chapelle de Kamppi')).toBeTruthy();
  expect(plainSteps()).toBe(0);
});

test('a walk without audio keeps its steps', async () => {
  const walk = walks.find((w) => !hasScenes(w))!;
  await render(<WalkViewerModal walk={walk} onClose={jest.fn()} />);
  expect(screen.queryAllByLabelText(/^Récit \d/)).toHaveLength(0);
  expect(plainSteps()).toBe(walk.stops.length);
});
