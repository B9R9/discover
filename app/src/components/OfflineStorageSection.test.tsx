import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { Alert } from 'react-native';

import { CITIES } from '@/features/city/cities';
import { readCachedCityPack } from '@/features/city/cityPackSync';
import { deleteCityPack, downloadCityPack } from '@/features/city/cityPackStorage';
import { setLanguage } from '@/lib/i18n/language';

import { OfflineStorageSection } from './OfflineStorageSection';

const mockDb = {};

jest.mock('expo-sqlite', () => ({ useSQLiteContext: () => mockDb }));
jest.mock('@/features/audioWalk/mediaCache', () => ({
  getCityStorageBytes: jest.fn(() => Promise.resolve(0)),
  deleteCityMedia: jest.fn(() => Promise.resolve()),
  formatMegabytes: (bytes: number) => `${bytes} Mo`,
}));
jest.mock('@/features/city/cityPackSync', () => ({
  readCachedCityPack: jest.fn(),
}));
jest.mock('@/features/city/cityPackStorage', () => ({
  deleteCityPack: jest.fn(),
  downloadCityPack: jest.fn(),
}));

const previousApiUrl = process.env.EXPO_PUBLIC_CITY_PACK_API_URL;

beforeEach(() => {
  jest.clearAllMocks();
  setLanguage('fr');
  process.env.EXPO_PUBLIC_CITY_PACK_API_URL = 'https://demo.example';
  (readCachedCityPack as jest.Mock).mockResolvedValue(null);
  (downloadCityPack as jest.Mock).mockResolvedValue({
    status: 'updated',
    pack: { cityId: 'helsinki', etag: '"v1"', payload: {}, updatedAt: 1 },
  });
  (deleteCityPack as jest.Mock).mockResolvedValue(undefined);
});

afterAll(() => {
  if (previousApiUrl === undefined) delete process.env.EXPO_PUBLIC_CITY_PACK_API_URL;
  else process.env.EXPO_PUBLIC_CITY_PACK_API_URL = previousApiUrl;
});

test('downloads a city pack from the offline storage screen', async () => {
  await render(<OfflineStorageSection />);
  const [button] = await screen.findAllByText('TÉLÉCHARGER');
  await act(async () => {
    fireEvent.press(button!);
  });
  await waitFor(() =>
    expect(downloadCityPack).toHaveBeenCalledWith(expect.anything(), CITIES.helsinki),
  );
});

test('confirms before deleting only the city pack', async () => {
  (readCachedCityPack as jest.Mock).mockImplementation(async (_db, cityId) =>
    cityId === 'helsinki' ? { cityId: 'helsinki', etag: '"v1"', payload: {}, updatedAt: 1 } : null,
  );
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
  try {
    await render(<OfflineStorageSection />);
    await act(async () => {
      fireEvent.press(await screen.findByText('SUPPRIMER LE PACK'));
    });
    expect(alert).toHaveBeenCalled();
    const buttons = alert.mock.calls[0]?.[2];
    const confirm = buttons?.find((button) => button.text === 'Supprimer le pack');
    await act(async () => {
      confirm?.onPress?.();
    });
    await waitFor(() => expect(deleteCityPack).toHaveBeenCalledWith(expect.anything(), 'helsinki'));
  } finally {
    alert.mockRestore();
  }
});
