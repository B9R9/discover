import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { AddToPlannerButton } from './AddToPlannerButton';

const mockRunAsync = jest.fn(() => Promise.resolve());
const mockGetAllAsync = jest.fn(() =>
  Promise.resolve([
    {
      id: 'plist:1',
      cityId: 'helsinki',
      title: 'Week-end à Helsinki',
      startDate: null,
      endDate: null,
      createdAt: 1,
    },
  ]),
);
const mockGetFirstAsync = jest.fn(() => Promise.resolve({ maxPos: 0 }));

jest.mock('expo-sqlite', () => ({
  useSQLiteContext: () => ({
    runAsync: mockRunAsync,
    getAllAsync: mockGetAllAsync,
    getFirstAsync: mockGetFirstAsync,
  }),
}));

describe('AddToPlannerButton', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('opens picker, assigns a day, and saves item to SQLite', async () => {
    await render(<AddToPlannerButton itemType="place" targetId="hel-1" title="Oodi" />);

    await fireEvent.press(screen.getByText(/Ajouter à l’agenda/i));
    await waitFor(() => expect(screen.getByText('Week-end à Helsinki')).toBeTruthy());

    await fireEvent.press(screen.getByText('Jour 2'));
    await fireEvent.press(screen.getByText('Week-end à Helsinki'));

    await waitFor(() =>
      expect(mockRunAsync).toHaveBeenCalledWith(
        expect.stringContaining('INSERT INTO planner_items'),
        expect.arrayContaining(['plist:1', 2, 'place', 'hel-1', 'Oodi']),
      ),
    );
    expect(screen.getByText(/Ajouté/i)).toBeTruthy();
  });
});
