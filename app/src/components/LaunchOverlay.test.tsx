import { act, render, screen } from '@testing-library/react-native';
import * as SplashScreen from 'expo-splash-screen';

import { t } from '@/lib/i18n/t';
import { motion } from '@/theme/tokens';

import { LaunchOverlay } from './LaunchOverlay';

jest.mock('react-native-worklets', () =>
  jest.requireActual('react-native-worklets/lib/module/mock'),
);
jest.mock('expo-splash-screen', () => ({ hideAsync: jest.fn(() => Promise.resolve()) }));

describe('LaunchOverlay', () => {
  it('covers the app, then leaves on its own', async () => {
    jest.useFakeTimers();
    await render(<LaunchOverlay />);
    expect(screen.getByLabelText(t('loading.maps'))).toBeTruthy();
    expect(SplashScreen.hideAsync).not.toHaveBeenCalled();

    await act(() => jest.advanceTimersByTime(motion.splash));
    expect(screen.queryByLabelText(t('loading.maps'))).toBeNull();
    jest.useRealTimers();
  });
});
