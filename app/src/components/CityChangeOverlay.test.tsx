import { act, render, screen } from '@testing-library/react-native';

import { startCityChange } from '@/features/city/cityChange';
import { currentCity, setCurrentCity } from '@/features/city/useCity';
import { motion } from '@/theme/tokens';

import { CityChangeOverlay } from './CityChangeOverlay';

jest.mock('react-native-worklets', () =>
  jest.requireActual('react-native-worklets/lib/module/mock'),
);

describe('CityChangeOverlay', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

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

  it('does nothing for the city already shown', () => {
    setCurrentCity('paris');
    expect(startCityChange('paris')).toBe(false);
  });
});
