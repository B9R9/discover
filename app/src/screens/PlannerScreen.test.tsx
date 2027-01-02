import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { PlannerScreen } from './PlannerScreen';

const mockRunAsync = jest.fn(() => Promise.resolve());
const mockGetAllAsync = jest.fn((sql: string) => {
  if (sql.includes('FROM planner_lists')) {
    return Promise.resolve([
      {
        id: 'plist:1',
        cityId: 'helsinki',
        title: 'Week-end',
        startDate: null,
        endDate: null,
        createdAt: 1,
      },
    ]);
  }
  if (sql.includes('FROM planner_items')) {
    return Promise.resolve([
      {
        id: 'pitem:1',
        listId: 'plist:1',
        dayIndex: 1,
        itemType: 'place',
        targetId: 'hel-1',
        title: 'Oodi',
        position: 0,
        note: '',
        doneAt: null,
      },
    ]);
  }
  return Promise.resolve([]);
});

const mockDb = {
  runAsync: mockRunAsync,
  getAllAsync: mockGetAllAsync,
};

jest.mock('expo-sqlite', () => ({
  useSQLiteContext: () => mockDb,
}));
jest.mock('expo-router', () => ({ router: { back: jest.fn(), push: jest.fn() } }));

describe('PlannerScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('switches between wishlists and day-by-day agenda and enforces free limit', async () => {
    await render(<PlannerScreen hasFullAccess={false} />);
    await waitFor(() => expect(screen.getByText('Oodi')).toBeTruthy());

    await fireEvent.press(screen.getByText('Agenda'));
    await waitFor(() => expect(screen.getByText('1. Oodi')).toBeTruthy());

    await fireEvent.press(screen.getByText('Listes'));
    await fireEvent.changeText(screen.getByPlaceholderText(/Nouvelle liste/i), 'S’il pleut');
    await fireEvent.press(screen.getByText('+'));

    await waitFor(() => expect(screen.getByText(/limitée/i)).toBeTruthy());
  });
});
