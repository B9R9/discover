import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { recordImportedDiscoveries } from '@/db/galleryImport';
import { migrate } from '@/db/migrations';
import { replaceCachedPlaces } from '@/db/placesCache';
import { openTestDb } from '@/db/testDb';
import { getActiveTrip } from '@/db/trips';
import type { Db } from '@/db/types';
import { startTrip, stopTrip, summarizeTrip } from '@/features/trips/trips';

import { TripsSection } from './TripsSection';

let mockDb: Db;
// These tests cover the hidden features too: their code stays, behind the flags.
jest.mock('@/features/flags/features', () => ({
  FEATURES: {
    circle: true,
    tripShare: true,
    galleryImport: true,
    tripReminders: true,
    audioRecording: true,
    outings: true,
  },
}));
jest.mock('expo-sqlite', () => ({ useSQLiteContext: () => mockDb }));
jest.mock('expo-media-library', () => ({
  getPermissionsAsync: () => Promise.resolve({ granted: false, canAskAgain: true }),
}));
jest.mock('@/features/account/useSession', () => ({ useSession: () => null }));
jest.mock('@/features/social/walksApi', () => ({ publishTripWalk: jest.fn() }));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));

test('starts a trip from Moi, with the typed name', async () => {
  mockDb = openTestDb();
  const db = mockDb;
  await migrate(db);
  const onChanged = jest.fn();
  await render(
    <TripsSection
      trips={{ active: null, ended: [], reminderDays: null, autoStopped: null }}
      onChanged={onChanged}
    />,
  );
  await fireEvent.press(screen.getByText('COMMENCER UN VOYAGE'));
  await fireEvent.changeText(screen.getByLabelText('Nom du voyage'), 'Suomenlinna');
  await fireEvent.press(screen.getByText('COMMENCER'));
  await waitFor(() => expect(onChanged).toHaveBeenCalled());
  expect((await getActiveTrip(db))?.name).toBe('Suomenlinna');
});

test('explains what is read before asking for the gallery', async () => {
  mockDb = openTestDb();
  await migrate(mockDb);
  await render(
    <TripsSection
      trips={{ active: null, ended: [], reminderDays: null, autoStopped: null }}
      onChanged={jest.fn()}
    />,
  );
  await fireEvent.press(screen.getByText('IMPORTER DEPUIS LA GALERIE'));
  expect(await screen.findByText('Tes photos, ta carte')).toBeTruthy();
  expect(screen.getByText("AUTORISER L'ACCÈS AUX PHOTOS")).toBeTruthy();
});

test('sharing an ended trip ticks its places and asks about private zones first', async () => {
  mockDb = openTestDb();
  const db = mockDb;
  await migrate(db);
  await replaceCachedPlaces(
    db,
    'helsinki',
    [
      {
        id: 'osm:1',
        areaId: 'helsinki',
        name: 'Kauppatori',
        latitude: 60.1675,
        longitude: 24.9525,
        category: null,
      },
    ],
    1,
  );
  await startTrip(db, 'Été', 1000);
  await recordImportedDiscoveries(db, [
    {
      placeId: 'osm:1',
      assetId: 'a',
      uri: 'content://a',
      position: { latitude: 60.1675, longitude: 24.9525 },
      accuracy: null,
      takenAt: 2000,
    },
  ]);
  const ended = await stopTrip(db, 'now', 3000);
  const summary = await summarizeTrip(db, ended!, 3000);
  await render(
    <TripsSection
      trips={{ active: null, ended: [summary], reminderDays: null, autoStopped: null }}
      onChanged={jest.fn()}
    />,
  );
  await fireEvent.press(screen.getByText('Été'));
  await fireEvent.press(screen.getByText('PARTAGER AVEC MES AMIS'));
  expect(await screen.findByText('Kauppatori')).toBeTruthy();
  expect(screen.getByText('Tes amis verront 1 lieux · pas de trajet')).toBeTruthy();
  expect(screen.getByText('Connecte-toi dans Moi pour partager.')).toBeTruthy();
});
