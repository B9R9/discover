import type { frEvents } from './frEvents';

// Swedish texts for the events and feasts.
export const svEvents: Record<keyof typeof frEvents, string> = {
  'events.title': 'Just nu i Helsingfors',
  'events.here': 'Just nu här',
  'events.nextFeasts': 'Nästa högtider',
  'events.exhibitions': 'Utställningar',
  'events.concerts': 'Konserter',
  'events.exhibition': 'Utställning',
  'events.concert': 'Konsert',
  'events.feast': 'Högtid',
  'events.until': 'Till och med {date}',
  'events.fromTo': '{from} – {to}',
  'events.longRun': 'Året runt',
  'events.approximate': '{month}, datum bekräftas senare',
  'events.more': 'Visa {count} till',
  'events.less': 'Visa färre',
  'events.empty': 'Programmet är inte tillgängligt just nu.',
  'events.opensSite': 'Öppnar webbplatsen',
  'events.close': 'Stäng',
  'events.onMap': 'Evenemang på kartan',
  'events.source': 'Källa: Helsingfors stad, Linked Events (CC BY 4.0)',
  'feast.newYear.name': 'Nyår',
  'feast.newYear.text': 'Gratis konsert och nedräkning på Medborgartorget framför Ode.',
  'feast.vappu.name': 'Vappen',
  'feast.vappu.text':
    'Den 30 april kl. 18 får Havis Amanda sin studentmössa intill Salutorget. Den 1 maj har hela staden picknick i Brunnsparken.',
  'feast.hanami.name': 'Hanami i Kasberget',
  'feast.hanami.text':
    'Picknick under blommande körsbärsträd i Kasberget. Datumet följer blomningen.',
  'feast.helsinkiDay.name': 'Helsingforsdagen',
  'feast.helsinkiDay.text': 'Stadens födelsedag med gratis evenemang överallt.',
  'feast.juhannus.name': 'Midsommar',
  'feast.juhannus.text': 'Stora brasor vid vattnet på Fölisön. Många butiker håller stängt.',
  'feast.artsNight.name': 'Konstens natt',
  'feast.artsNight.text':
    'En kväll med konserter och föreställningar på gator, museer och innergårdar.',
  'feast.independence.name': 'Självständighetsdagen',
  'feast.independence.text': 'Ljus i fönstren och studenternas fackeltåg till Senatstorget.',
  'feast.lucia.name': 'Luciadagen',
  'feast.lucia.text': 'Lucia skrider nedför domkyrkans trappor, följd av sitt ljuståg.',
};
