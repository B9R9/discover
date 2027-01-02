import { act, fireEvent, render, screen } from '@testing-library/react-native';

import Explore from '@/app/explore';
import type { CityId } from '@/features/city/cities';
import { findDestination } from '@/features/city/destinations';
import { applyCityChange, endCityChange } from '@/features/city/cityChange';
import { setCurrentCity } from '@/features/city/useCity';

import { GUIDES } from './useGuidePlaces';

// One database for the whole app, as in real life: a new one per render would reload for ever.
jest.mock('expo-sqlite', () => {
  const db = {
    getFirstAsync: () => Promise.resolve(null),
    getAllAsync: () => Promise.resolve([]),
    runAsync: () => Promise.resolve(),
  };
  return { useSQLiteContext: () => db };
});
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

afterEach(async () => {
  await act(async () => setCurrentCity('helsinki'));
});

test('Explore shows the complete Turku guide after the city change', async () => {
  await render(<Explore />);
  await fireEvent.press(screen.getByLabelText('Helsinki'));
  await fireEvent.press(screen.getByText('Turku'));
  await act(async () => {
    applyCityChange();
    endCityChange();
  });
  for (const place of GUIDES.turku ?? []) {
    expect(screen.getByText(place.name)).toBeTruthy();
    expect(screen.getByText(place.address)).toBeTruthy();
  }
  expect(screen.queryByText('Aleksanterinkatu 26')).toBeNull();
});

test('Explore shows the complete Tampere guide after the city change', async () => {
  await render(<Explore />);
  await fireEvent.press(screen.getByLabelText('Helsinki'));
  await fireEvent.press(screen.getByText('Tampere'));
  await act(async () => {
    applyCityChange();
    endCityChange();
  });
  for (const place of GUIDES.tampere ?? []) {
    expect(screen.getByText(place.name)).toBeTruthy();
    expect(screen.getByText(place.address)).toBeTruthy();
  }
  expect(screen.queryByText('Aleksanterinkatu 26')).toBeNull();
});

test('Explore shows the complete Rovaniemi guide after the city change', async () => {
  await render(<Explore />);
  await fireEvent.press(screen.getByLabelText('Helsinki'));
  await fireEvent.press(screen.getByText('Rovaniemi'));
  await act(async () => {
    applyCityChange();
    endCityChange();
  });
  for (const place of GUIDES.rovaniemi ?? []) {
    expect(screen.getByText(place.name)).toBeTruthy();
    expect(screen.getByText(place.address)).toBeTruthy();
  }
  expect(screen.queryByText('Aleksanterinkatu 26')).toBeNull();
});

test.each(['fiskars', 'billnas', 'mathildedal', 'blanc-mesnil', 'bordeaux', 'new-york'] as const)(
  'Explore shows the complete %s guide after the city change',
  async (id: CityId) => {
    await render(<Explore />);
    await fireEvent.press(screen.getByLabelText('Helsinki'));
    const destination = findDestination(id)!;
    const label = destination.kind === 'art_village' ? `🎨 ${destination.name}` : destination.name;
    await fireEvent.press(screen.getByText(label));
    await act(async () => {
      applyCityChange();
      endCityChange();
    });
    for (const place of GUIDES[id] ?? []) {
      expect(screen.getByText(place.name)).toBeTruthy();
      expect(screen.getAllByText(place.address).length).toBeGreaterThan(0);
    }
    expect(screen.queryByText('Aleksanterinkatu 26')).toBeNull();
  },
);

test('Explore shows every address of the chosen city, and only those', async () => {
  await render(<Explore />);
  expect(screen.getByText('Aleksanterinkatu 26')).toBeTruthy();
  await fireEvent.press(screen.getByLabelText('Helsinki'));
  await fireEvent.press(screen.getByText('Paris'));
  // What CityChangeOverlay does once it covers the app, then when it leaves.
  await act(async () => {
    applyCityChange();
    endCityChange();
  });
  for (const place of GUIDES.paris ?? []) {
    expect(screen.getByText(place.name)).toBeTruthy();
    expect(screen.getByText(place.address)).toBeTruthy();
  }
  expect(screen.queryByText('Aleksanterinkatu 26')).toBeNull();
});
