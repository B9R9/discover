import { act, fireEvent, render, screen } from '@testing-library/react-native';

import Explore from '@/app/explore';
import { applyCityChange, endCityChange } from '@/features/city/cityChange';
import { setCurrentCity } from '@/features/city/useCity';

import { GUIDES } from './useGuidePlaces';

jest.mock('expo-sqlite', () => ({
  useSQLiteContext: () => ({
    getFirstAsync: () => Promise.resolve(null),
    runAsync: () => Promise.resolve(),
  }),
}));
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

afterEach(async () => {
  await act(async () => setCurrentCity('helsinki'));
});

test('Explore shows every address of the chosen city, and only those', async () => {
  await render(<Explore />);
  expect(screen.getByText('Aleksanterinkatu 26')).toBeTruthy();
  await fireEvent.press(screen.getByText('Paris'));
  // What CityChangeOverlay does once it covers the app, then when it leaves.
  await act(async () => {
    applyCityChange();
    endCityChange();
  });
  for (const place of GUIDES.paris) {
    expect(screen.getByText(place.name)).toBeTruthy();
    expect(screen.getByText(place.address)).toBeTruthy();
  }
  expect(screen.queryByText('Aleksanterinkatu 26')).toBeNull();
});
