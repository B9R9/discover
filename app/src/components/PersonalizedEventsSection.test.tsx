import type { DetourEvent } from '@discover/shared';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { PersonalizedEventsSection } from './PersonalizedEventsSection';

const mockRunAsync = jest.fn(() => Promise.resolve());
const mockGetAllAsync = jest.fn(() => Promise.resolve([]));
const mockDb = {
  runAsync: mockRunAsync,
  getAllAsync: mockGetAllAsync,
};

jest.mock('expo-sqlite', () => ({
  useSQLiteContext: () => mockDb,
}));

const EVENTS: DetourEvent[] = [
  {
    id: 'e1',
    title: 'Expo Lumière',
    kind: 'exhibition',
    theme: 'art',
    description: 'Expo',
    placeName: 'Ateneum',
    venueId: 'hel-ateneum',
    area: 'Center',
    latitude: 60.17,
    longitude: 24.94,
    startsAt: new Date(Date.now() - 3600_000).toISOString(),
    endsAt: new Date(Date.now() + 86400_000).toISOString(),
    free: true,
    priceNote: 'Gratuit',
  },
  {
    id: 'e2',
    title: 'Concert Jazz',
    kind: 'concert',
    theme: 'music',
    description: 'Concert',
    placeName: 'Tavastia',
    venueId: 'hel-tavastia',
    area: 'Kamppi',
    latitude: 60.17,
    longitude: 24.93,
    startsAt: new Date(Date.now() - 3600_000).toISOString(),
    endsAt: new Date(Date.now() + 86400_000).toISOString(),
    free: false,
    priceNote: '18 €',
  },
];

describe('PersonalizedEventsSection', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('shows lockedPreview with 1 event and saves taste chip / dismiss actions locally', async () => {
    await render(
      <PersonalizedEventsSection
        events={EVENTS}
        timeZone="Europe/Helsinki"
        favoritePlaceIds={['hel-ateneum']}
        lockedPreview
      />,
    );

    await waitFor(() => expect(screen.getByText('Expo Lumière')).toBeTruthy());
    expect(screen.queryByText('Concert Jazz')).toBeNull();
    expect(screen.getByText(/1 autre/i)).toBeTruthy();

    await fireEvent.press(screen.getByText('Gratuit'));
    await waitFor(() =>
      expect(mockRunAsync).toHaveBeenCalledWith(
        expect.stringContaining('INSERT INTO taste_preferences'),
        expect.arrayContaining(['free', 1]),
      ),
    );
  });
});
