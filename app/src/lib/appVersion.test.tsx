import { render, screen } from '@testing-library/react-native';

import { SettingsModal } from '@/components/SettingsModal';

import { appVersionLabel, formatAppVersion } from './appVersion';

jest.mock('expo-sqlite', () => {
  const db = {
    getFirstAsync: jest.fn().mockResolvedValue(null),
    runAsync: jest.fn().mockResolvedValue(undefined),
  };
  return { useSQLiteContext: () => db };
});

test('formats version cleanly on main, feature branches, and fallback', () => {
  expect(formatAppVersion({})).toBe('1.0.0');
  expect(
    formatAppVersion({
      version: '1.2.0',
      gitSha: '3fbb64d',
      gitBranch: 'main',
      buildDate: '2027-01-02',
    }),
  ).toBe('1.2.0 · 3fbb64d · 2027-01-02');
  expect(
    formatAppVersion({
      version: '1.2.0',
      buildNumber: '42',
      gitSha: 'a1b2c3d',
      gitBranch: 'feat/monetization',
      buildDate: '2027-01-02',
    }),
  ).toBe('1.2.0 (42) · feat/monetization@a1b2c3d · 2027-01-02');
});

test('SettingsModal displays the active app version row without soon disabled state', async () => {
  await render(<SettingsModal visible onClose={() => {}} />);
  expect(screen.getByText('Version')).toBeTruthy();
  expect(screen.getByText(appVersionLabel())).toBeTruthy();
});
