import type { frEvents } from './frEvents';

// English texts for the events and feasts.
export const enEvents: Record<keyof typeof frEvents, string> = {
  'events.title': 'On now in Helsinki',
  'events.here': 'On here',
  'events.nextFeasts': 'Next celebrations',
  'events.exhibitions': 'Exhibitions',
  'events.concerts': 'Concerts',
  'events.exhibition': 'Exhibition',
  'events.concert': 'Concert',
  'events.feast': 'Celebration',
  'events.until': 'Until {date}',
  'events.fromTo': '{from} to {to}',
  'events.longRun': 'All year round',
  'events.approximate': '{month}, date to be confirmed',
  'events.more': 'Show {count} more',
  'events.less': 'Show less',
  'events.empty': 'The programme is not available right now.',
  'events.opensSite': 'Opens the website',
  'events.close': 'Close',
  'events.onMap': 'Events on the map',
  'events.source': 'Source: City of Helsinki, Linked Events (CC BY 4.0)',
  'feast.newYear.name': 'New Year',
  'feast.newYear.text': 'Free concert and countdown on Kansalaistori square, in front of Oodi.',
  'feast.vappu.name': 'Vappu',
  'feast.vappu.text':
    'On 30 April at 6 pm the Havis Amanda statue gets her student cap, next to the Market Square. On 1 May the whole city picnics in Kaivopuisto.',
  'feast.hanami.name': 'Roihuvuori Hanami',
  'feast.hanami.text':
    'A picnic under the cherry blossoms of Roihuvuori park. The date follows the bloom.',
  'feast.helsinkiDay.name': 'Helsinki Day',
  'feast.helsinkiDay.text': "The city's birthday, with free events all over town.",
  'feast.juhannus.name': 'Juhannus',
  'feast.juhannus.text': 'Midsummer: big bonfires by the water at Seurasaari. Many shops close.',
  'feast.artsNight.name': 'Night of the Arts',
  'feast.artsNight.text': 'An evening of concerts and shows in streets, museums and courtyards.',
  'feast.independence.name': 'Independence Day',
  'feast.independence.text':
    'Candles in the windows and a student torchlight procession to Senate Square.',
  'feast.lucia.name': "Saint Lucia's Day",
  'feast.lucia.text': 'Lucia comes down the cathedral steps, followed by her procession of lights.',
};
