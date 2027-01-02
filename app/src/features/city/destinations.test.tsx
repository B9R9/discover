import { fireEvent, render, screen } from '@testing-library/react-native';

import { CountryCultureCard } from '@/components/CountryCultureCard';
import { DestinationPickerSheet } from '@/components/DestinationPickerSheet';
import { setLanguage } from '@/lib/i18n/language';

import { DESTINATIONS, destinationsByCountry, findDestination } from './destinations';

beforeEach(() => setLanguage('fr'));

test('all 12 destinations have unique IDs and autonomous bounds', () => {
  const ids = DESTINATIONS.map((d) => d.id);
  expect(new Set(ids).size).toBe(12);
  expect(destinationsByCountry('finland').cities.map((c) => c.id)).toEqual([
    'helsinki',
    'porvoo',
    'turku',
    'tampere',
    'rovaniemi',
  ]);
  expect(destinationsByCountry('finland').artVillages.map((c) => c.id)).toEqual([
    'fiskars',
    'billnas',
    'mathildedal',
  ]);
  expect(destinationsByCountry('france').cities.map((c) => c.id)).toEqual([
    'paris',
    'blanc-mesnil',
    'bordeaux',
  ]);
  expect(findDestination('new-york')?.timeZone).toBe('America/New_York');
});

test('DestinationPickerSheet groups countries and separates art villages', async () => {
  await render(
    <DestinationPickerSheet
      visible
      selectedId="helsinki"
      onSelect={jest.fn()}
      onClose={jest.fn()}
    />,
  );
  expect(screen.getByText(/FINLANDE/)).toBeTruthy();
  expect(screen.getByText(/FRANCE/)).toBeTruthy();
  expect(screen.getByText(/ÉTATS-UNIS/)).toBeTruthy();
  expect(screen.getByText(/Fiskars/)).toBeTruthy();
  expect(screen.getByText(/Mathildedal/)).toBeTruthy();
  expect(screen.getByText(/Billnäs/)).toBeTruthy();
  expect(screen.getByText(/Le Blanc-Mesnil/)).toBeTruthy();
  expect(screen.getByText(/Bordeaux/)).toBeTruthy();
  expect(screen.getByText(/New York/)).toBeTruthy();
});

test('CountryCultureCard toggles open and reveals country habits', async () => {
  await render(<CountryCultureCard countryId="finland" />);
  expect(screen.queryByText(/Étiquette du sauna/)).toBeNull();
  await fireEvent.press(screen.getByText(/survivre \(et briller\) en Finlande/));
  expect(screen.getByText(/Étiquette du sauna/)).toBeTruthy();
});
