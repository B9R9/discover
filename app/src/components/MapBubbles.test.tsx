jest.mock('expo-sqlite', () => ({
  useSQLiteContext: () => ({
    getAllAsync: () => Promise.resolve([]),
    getFirstAsync: () => Promise.resolve(null),
    runAsync: () => Promise.resolve(),
  }),
}));
import type { SharedWalk } from '@discover/shared';
import { fireEvent, render, screen } from '@testing-library/react-native';

import type { CachedPlace } from '@/db/placesCache';
import { setLanguage } from '@/lib/i18n/language';

import { PlaceBubble, WalkBubble } from './MapBubbles';

beforeEach(() => setLanguage('fr'));

const walk = {
  id: 'walk-0',
  name: 'Helsinki : Kaivopuisto et le front de mer',
  distanceMeters: 2340,
  durationSeconds: 1740,
} as SharedWalk;
const place = { id: 'hel-0', name: 'Café Regatta', category: 'café' } as CachedPlace;

test('the walk bubble gives the name, the length and the way to the start', async () => {
  const onRoute = jest.fn();
  const onClose = jest.fn();
  const onStart = jest.fn();
  await render(
    <WalkBubble
      walk={walk}
      routeLoading={false}
      onStart={onStart}
      onRoute={onRoute}
      onClose={onClose}
    />,
  );
  expect(screen.getByText('Kaivopuisto et le front de mer')).toBeTruthy();
  expect(screen.getByText('2,3 km · 29 min à pied')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'COMMENCER LA BALADE' }));
  expect(onStart).toHaveBeenCalledTimes(1);
  await fireEvent.press(screen.getByRole('button', { name: 'ALLER AU DÉPART' }));
  expect(onRoute).toHaveBeenCalledTimes(1);
  await fireEvent.press(screen.getByRole('button', { name: 'Fermer' }));
  expect(onClose).toHaveBeenCalledTimes(1);
});

test('the place bubble offers the walk that starts there', async () => {
  const onWalks = jest.fn();
  await render(
    <PlaceBubble
      place={place}
      icon="☕"
      routeLoading={false}
      walkFromHere
      onRoute={jest.fn()}
      onWalks={onWalks}
      onClose={jest.fn()}
    />,
  );
  expect(screen.getByText('CAFÉ')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'BALADE D’ICI' }));
  expect(onWalks).toHaveBeenCalledTimes(1);
});
