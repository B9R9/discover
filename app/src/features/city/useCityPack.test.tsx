import { render, waitFor } from '@testing-library/react-native';

import { readCachedCityPack, syncCityPack } from './cityPackSync';
import { CITIES, type City } from './cities';
import type { DestinationPackInput } from './destinationPack';
import { isCityPackDeleted } from './cityPackStorage';
import { useCityPack } from './useCityPack';

const mockDb = {};

jest.mock('expo-sqlite', () => ({ useSQLiteContext: () => mockDb }));
jest.mock('./cityPackSync', () => ({
  readCachedCityPack: jest.fn(),
  syncCityPack: jest.fn(),
}));
jest.mock('./cityPackStorage', () => ({
  isCityPackDeleted: jest.fn(() => Promise.resolve(false)),
}));

const readMock = jest.mocked(readCachedCityPack);

function pack(city: City, name: string): DestinationPackInput {
  return {
    places: [],
    moods: [],
    walks: [{ name, waypoints: [city.center, city.center] }],
  };
}

test('does not render the previous city pack while the next city loads', async () => {
  const previousEnv = process.env.EXPO_PUBLIC_CITY_PACK_API_URL;
  delete process.env.EXPO_PUBLIC_CITY_PACK_API_URL;
  const helsinkiPack = pack(CITIES.helsinki, 'helsinki');
  const parisPack = pack(CITIES.paris, 'paris');
  const renders: { cityId: City['id']; pack: DestinationPackInput | null }[] = [];

  function Probe({ city }: { city: City }) {
    const currentPack = useCityPack(city);
    renders.push({ cityId: city.id, pack: currentPack });
    return null;
  }

  readMock.mockImplementation(async (_db, cityId) => ({
    cityId: String(cityId),
    etag: '',
    payload: cityId === 'helsinki' ? helsinkiPack : parisPack,
    updatedAt: 0,
  }));

  try {
    const view = await render(<Probe city={CITIES.helsinki} />);
    await waitFor(() => expect(renders.at(-1)?.pack).toEqual(helsinkiPack));
    renders.length = 0;

    await view.rerender(<Probe city={CITIES.paris} />);
    expect(renders[0]?.cityId).toBe('paris');
    expect(renders[0]?.pack).toBeNull();
    await waitFor(() => expect(renders.at(-1)?.pack).toEqual(parisPack));
  } finally {
    if (previousEnv === undefined) delete process.env.EXPO_PUBLIC_CITY_PACK_API_URL;
    else process.env.EXPO_PUBLIC_CITY_PACK_API_URL = previousEnv;
    readMock.mockReset();
  }
});

test('does not automatically sync a deleted city pack', async () => {
  const previousEnv = process.env.EXPO_PUBLIC_CITY_PACK_API_URL;
  process.env.EXPO_PUBLIC_CITY_PACK_API_URL = 'https://demo.example';
  const deletedMock = jest.mocked(isCityPackDeleted);
  const syncMock = jest.mocked(syncCityPack);
  deletedMock.mockImplementation(() => Promise.resolve(true));
  readMock.mockImplementation(async () => null);
  syncMock.mockClear();

  function Probe() {
    useCityPack(CITIES.helsinki);
    return null;
  }

  try {
    await render(<Probe />);
    await waitFor(() => expect(deletedMock).toHaveBeenCalled());
    await Promise.resolve();
    expect(syncMock).not.toHaveBeenCalled();
  } finally {
    deletedMock.mockImplementation(() => Promise.resolve(false));
    syncMock.mockReset();
    readMock.mockReset();
    if (previousEnv === undefined) delete process.env.EXPO_PUBLIC_CITY_PACK_API_URL;
    else process.env.EXPO_PUBLIC_CITY_PACK_API_URL = previousEnv;
  }
});
