import { act, render, screen } from '@testing-library/react-native';

import { CITIES, type CityId } from '@/features/city/cities';
import { startCityChange } from '@/features/city/cityChange';
import { SKYLINES } from '@/features/city/skylines';
import { currentCity, setCurrentCity } from '@/features/city/useCity';
import { motion } from '@/theme/tokens';

import { CityChangeOverlay } from './CityChangeOverlay';

jest.mock('react-native-worklets', () =>
  jest.requireActual('react-native-worklets/lib/module/mock'),
);

describe('CityChangeOverlay', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => {
    setCurrentCity('helsinki');
    jest.useRealTimers();
  });

  it('shows the new city for 3 seconds and changes city once covered', async () => {
    setCurrentCity('helsinki');
    await render(<CityChangeOverlay />);
    expect(screen.queryByText('Paris')).toBeNull();

    await act(() => startCityChange('paris'));
    expect(screen.getByText('Paris')).toBeTruthy();
    expect(currentCity().id).toBe('helsinki');
    expect(startCityChange('paris')).toBe(false);

    await act(() => jest.advanceTimersByTime(500));
    expect(currentCity().id).toBe('paris');

    await act(() => jest.advanceTimersByTime(motion.city - 600));
    expect(screen.getByText('Paris')).toBeTruthy();
    await act(() => jest.advanceTimersByTime(100));
    expect(screen.queryByText('Paris')).toBeNull();
  });

  it('shows Porvoo with its own illustration and completes the city change', async () => {
    setCurrentCity('helsinki');
    await render(<CityChangeOverlay />);
    await act(() => startCityChange('porvoo'));
    expect(screen.getByText('Porvoo')).toBeTruthy();
    expect(screen.getByText('Finlande')).toBeTruthy();

    await act(() => jest.advanceTimersByTime(500));
    expect(currentCity().id).toBe('porvoo');
    await act(() => jest.advanceTimersByTime(motion.city));
    expect(screen.queryByText('Porvoo')).toBeNull();
  });

  it('shows Turku with its own illustration and completes the city change', async () => {
    setCurrentCity('helsinki');
    await render(<CityChangeOverlay />);
    expect(SKYLINES.turku).toBeDefined();
    await act(() => startCityChange('turku'));
    expect(screen.getByText('Turku')).toBeTruthy();
    expect(screen.getByText('Finlande')).toBeTruthy();

    await act(() => jest.advanceTimersByTime(500));
    expect(currentCity().id).toBe('turku');
    await act(() => jest.advanceTimersByTime(motion.city));
    expect(screen.queryByText('Turku')).toBeNull();
  });

  it('shows Tampere with its own illustration and completes the city change', async () => {
    setCurrentCity('helsinki');
    await render(<CityChangeOverlay />);
    expect(SKYLINES.tampere).toBeDefined();
    await act(() => startCityChange('tampere'));
    expect(screen.getByText('Tampere')).toBeTruthy();
    expect(screen.getByText('Finlande')).toBeTruthy();

    await act(() => jest.advanceTimersByTime(500));
    expect(currentCity().id).toBe('tampere');
    await act(() => jest.advanceTimersByTime(motion.city));
    expect(screen.queryByText('Tampere')).toBeNull();
  });

  it('shows Rovaniemi with its own illustration and completes the city change', async () => {
    setCurrentCity('helsinki');
    await render(<CityChangeOverlay />);
    expect(SKYLINES.rovaniemi).toBeDefined();
    await act(() => startCityChange('rovaniemi'));
    expect(screen.getByText('Rovaniemi')).toBeTruthy();
    expect(screen.getByText('Finlande')).toBeTruthy();

    await act(() => jest.advanceTimersByTime(500));
    expect(currentCity().id).toBe('rovaniemi');
    await act(() => jest.advanceTimersByTime(motion.city));
    expect(screen.queryByText('Rovaniemi')).toBeNull();
  });

  it.each(['fiskars', 'billnas', 'mathildedal', 'blanc-mesnil', 'bordeaux', 'new-york'] as const)(
    'shows %s with its own illustration and completes the city change',
    async (id: CityId) => {
      setCurrentCity('helsinki');
      await render(<CityChangeOverlay />);
      expect(SKYLINES[id]).toBeDefined();
      await act(() => startCityChange(id));
      expect(screen.getByText(CITIES[id].name)).toBeTruthy();

      await act(() => jest.advanceTimersByTime(500));
      expect(currentCity().id).toBe(id);
      await act(() => jest.advanceTimersByTime(motion.city));
      expect(screen.queryByText(CITIES[id].name)).toBeNull();
    },
  );

  it('does nothing for the city already shown', () => {
    setCurrentCity('paris');
    expect(startCityChange('paris')).toBe(false);
  });
});
