import { setLanguage } from './src/lib/i18n/language';

jest.mock('expo-audio', () => ({
  RecordingPresets: {},
  setAudioModeAsync: jest.fn().mockResolvedValue(undefined),
  createAudioPlayer: jest.fn(() => ({
    play: jest.fn(),
    pause: jest.fn(),
    remove: jest.fn(),
    addListener: jest.fn(),
  })),
  useAudioPlayer: jest.fn(() => ({
    play: jest.fn(),
    pause: jest.fn(),
  })),
}));

// Tests check the French texts whatever the locale of the machine running them.
setLanguage('fr');
