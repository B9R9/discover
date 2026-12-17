import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { migrate } from '@/db/migrations';
import { openTestDb } from '@/db/testDb';
import { getActiveTrip } from '@/db/trips';
import type { Db } from '@/db/types';

import { TripsSection } from './TripsSection';

let mockDb: Db;
jest.mock('expo-sqlite', () => ({ useSQLiteContext: () => mockDb }));
jest.mock('expo-media-library', () => ({
  getPermissionsAsync: () => Promise.resolve({ granted: false, canAskAgain: true }),
}));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));

test('starts a trip from Moi, with the typed name', async () => {
  mockDb = openTestDb();
  const db = mockDb;
  await migrate(db);
  const onChanged = jest.fn();
  await render(<TripsSection trips={{ active: null, ended: [] }} onChanged={onChanged} />);
  await fireEvent.press(screen.getByText('COMMENCER UN VOYAGE'));
  await fireEvent.changeText(screen.getByLabelText('Nom du voyage'), 'Suomenlinna');
  await fireEvent.press(screen.getByText('COMMENCER'));
  await waitFor(() => expect(onChanged).toHaveBeenCalled());
  expect((await getActiveTrip(db))?.name).toBe('Suomenlinna');
});

test('explains what is read before asking for the gallery', async () => {
  mockDb = openTestDb();
  await migrate(mockDb);
  await render(<TripsSection trips={{ active: null, ended: [] }} onChanged={jest.fn()} />);
  await fireEvent.press(screen.getByText('IMPORTER DEPUIS LA GALERIE'));
  expect(await screen.findByText('Tes photos, ta carte')).toBeTruthy();
  expect(screen.getByText("AUTORISER L'ACCÈS AUX PHOTOS")).toBeTruthy();
});
