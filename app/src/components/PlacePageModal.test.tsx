jest.mock('expo-sqlite', () => ({
  useSQLiteContext: () => ({
    getAllAsync: () => Promise.resolve([]),
    getFirstAsync: () => Promise.resolve(null),
    runAsync: () => Promise.resolve(),
  }),
}));
import { fireEvent, render, screen } from '@testing-library/react-native';
import * as Speech from 'expo-speech';
import { Share } from 'react-native';

import { HistoricalPlaceTabs } from '@/components/HistoricalPlaceTabs';
import { PlaceBubble } from '@/components/MapBubbles';
import { PlacePageModal } from '@/components/PlacePageModal';
import type { CachedPlace } from '@/db/placesCache';
import { guideText, type ResolvedPlaceDetails } from '@/features/places/guideText';
import { buildPlaceShareMessage } from '@/features/places/sharePlace';
import { GUIDES } from '@/features/places/useGuidePlaces';
import { setLanguage } from '@/lib/i18n/language';

jest.mock('expo-speech', () => ({
  speak: jest.fn(),
  stop: jest.fn().mockResolvedValue(undefined),
}));

beforeEach(() => {
  jest.clearAllMocks();
  setLanguage('fr');
});

const SAMPLE_HISTORICAL: ResolvedPlaceDetails = {
  id: 'sample-hist',
  name: 'Café Ekberg 1852',
  address: 'Bulevardi 9',
  category: 'café',
  latitude: 60.16475,
  longitude: 24.9378,
  description:
    'La plus vieille pâtisserie du pays où même les fantômes commandent un bouchon au rhum.',
  longDescription:
    'Depuis 1852, Ekberg voit défiler poètes fauchés et habitués du matin autour de son comptoir en marbre.',
  tips: 'Arrivez avant 10 h pour attraper le Napoléon tout juste dressé côté vitrine.',
  history: {
    classic: 'Fondée par Fredrik Ekberg en 1852, installée sur Bulevardi depuis 1915.',
    unusual:
      'Pendant le rationnement, la maison gardait secrètement son levain et ses moules à bouchons au champagne.',
  },
  photoUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a1/sample.jpg/800px-sample.jpg',
  photoCredit: 'Wikimedia Commons',
  url: 'https://www.ekberg.fi/',
};

test('HistoricalPlaceTabs switches between overview, unusual story, classic history and tips inside the bubble', async () => {
  await render(<HistoricalPlaceTabs details={SAMPLE_HISTORICAL} />);
  expect(screen.getByText(/plus vieille pâtisserie/)).toBeTruthy();

  await fireEvent.press(screen.getByText('Insolite'));
  expect(screen.getByText(/rationnement/)).toBeTruthy();

  await fireEvent.press(screen.getByText('Histoire'));
  expect(screen.getByText(/Fredrik Ekberg en 1852/)).toBeTruthy();

  await fireEvent.press(screen.getByText('Tips'));
  expect(screen.getByText(/Napoléon tout juste dressé/)).toBeTruthy();
});

test('PlaceBubble launches audio and opens the full POI page', async () => {
  const onOpenPage = jest.fn();
  const place: CachedPlace = {
    id: 'hel-2',
    areaId: 'helsinki',
    name: 'Ekberg 1852',
    latitude: 60.16475,
    longitude: 24.9378,
    category: 'café',
    discovered: false,
    recommended: true,
  };
  await render(
    <PlaceBubble
      place={place}
      icon="☕"
      routeLoading={false}
      walkFromHere={false}
      onRoute={() => {}}
      onWalks={null}
      onOpenPage={onOpenPage}
      onClose={() => {}}
    />,
  );

  await fireEvent.press(screen.getByText('🔊 AUDIO'));
  expect(Speech.speak).toHaveBeenCalledTimes(1);
  expect(screen.getByText('⏹ STOP')).toBeTruthy();

  await fireEvent.press(screen.getByText('HISTOIRE'));
  expect(Speech.stop).toHaveBeenCalled();
  expect(onOpenPage).toHaveBeenCalledTimes(1);
});

test('PlacePageModal renders photo header, long story, dual history, tips, audio and share', async () => {
  const shareSpy = jest.spyOn(Share, 'share').mockResolvedValue({ action: 'sharedAction' });
  const onClose = jest.fn();

  await render(<PlacePageModal placeId="hel-2" events={[]} onClose={onClose} />);
  expect(screen.getByText('Ekberg 1852')).toBeTruthy();
  expect(screen.getByText('Bulevardi 9')).toBeTruthy();

  await fireEvent.press(screen.getByText("🔊 ÉCOUTER L'HISTOIRE"));
  expect(Speech.speak).toHaveBeenCalled();

  await fireEvent.press(screen.getByText('PARTAGER'));
  expect(shareSpy).toHaveBeenCalledTimes(1);

  await fireEvent.press(screen.getByLabelText('Retour'));
  expect(onClose).toHaveBeenCalled();
  shareSpy.mockRestore();
});

test('buildPlaceShareMessage highlights the unusual story and tip for easy sharing', () => {
  const msg = buildPlaceShareMessage(SAMPLE_HISTORICAL);
  expect(msg).toContain('Café Ekberg 1852 (Bulevardi 9)');
  expect(msg).toContain('rationnement');
  expect(msg).toContain('Astuce sur place');
  expect(msg).toContain('https://www.ekberg.fi/');
});

test('every Helsinki and Paris POI has enriched long descriptions and tips in fr, en and fi, and historical POIs have dual history', () => {
  let historicalCount = 0;
  for (const [city, list] of Object.entries(GUIDES)) {
    for (const place of list) {
      expect([city, place.id, Boolean(place.longDescription?.fr)]).toEqual([city, place.id, true]);
      expect([city, place.id, Boolean(place.longDescription?.en)]).toEqual([city, place.id, true]);
      expect([city, place.id, Boolean(place.longDescription?.fi)]).toEqual([city, place.id, true]);
      expect([city, place.id, Boolean(place.tips?.fr)]).toEqual([city, place.id, true]);
      expect([city, place.id, Boolean(place.tips?.en)]).toEqual([city, place.id, true]);
      expect([city, place.id, Boolean(place.tips?.fi)]).toEqual([city, place.id, true]);
      if (place.history) {
        historicalCount++;
        expect(place.history.classic.fr.length).toBeGreaterThan(25);
        expect(place.history.unusual.fr.length).toBeGreaterThan(25);
        expect(place.history.classic.en.length).toBeGreaterThan(25);
        expect(place.history.unusual.en.length).toBeGreaterThan(25);
      }
      setLanguage('fi');
      const resolvedFi = guideText(place.id);
      expect(resolvedFi?.longDescription.length).toBeGreaterThan(25);
    }
  }
  expect(historicalCount).toBeGreaterThanOrEqual(30);
});
