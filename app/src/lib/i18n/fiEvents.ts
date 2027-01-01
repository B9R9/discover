import type { frEvents } from './frEvents';

// Finnish texts for the events and feasts.
export const fiEvents: Record<keyof typeof frEvents, string> = {
  'events.title': 'Nyt Helsingissä',
  'events.here': 'Nyt täällä',
  'events.nextFeasts': 'Seuraavat juhlat',
  'events.exhibitions': 'Näyttelyt',
  'events.concerts': 'Konsertit',
  'events.exhibition': 'Näyttely',
  'events.concert': 'Konsertti',
  'events.feast': 'Juhla',
  'events.until': '{date} asti',
  'events.fromTo': '{from} – {to}',
  'events.longRun': 'Ympäri vuoden',
  'events.approximate': '{month}, päivä varmistuu myöhemmin',
  'events.more': 'Näytä {count} lisää',
  'events.less': 'Näytä vähemmän',
  'events.empty': 'Ohjelma ei ole nyt saatavilla.',
  'events.opensSite': 'Avaa verkkosivun',
  'events.close': 'Sulje',
  'events.onMap': 'Tapahtumat kartalla',
  'events.source': 'Lähde: Helsingin kaupunki, Linked Events (CC BY 4.0)',
  'feast.newYear.name': 'Uusivuosi',
  'feast.newYear.text': 'Ilmainen konsertti ja lähtölaskenta Kansalaistorilla Oodin edessä.',
  'feast.vappu.name': 'Vappu',
  'feast.vappu.text':
    'Havis Amanda saa ylioppilaslakin 30. huhtikuuta klo 18 Kauppatorin vieressä. Vapunpäivänä koko kaupunki on piknikillä Kaivopuistossa.',
  'feast.hanami.name': 'Roihuvuoren hanami',
  'feast.hanami.text':
    'Piknik kukkivien kirsikkapuiden alla Roihuvuoressa. Päivä riippuu kukinnasta.',
  'feast.helsinkiDay.name': 'Helsinki-päivä',
  'feast.helsinkiDay.text': 'Kaupungin syntymäpäivä ja ilmaisia tapahtumia ympäri kaupunkia.',
  'feast.juhannus.name': 'Juhannus',
  'feast.juhannus.text': 'Juhannuskokot meren rannalla Seurasaaressa. Monet kaupat ovat kiinni.',
  'feast.artsNight.name': 'Taiteiden yö',
  'feast.artsNight.text':
    'Ilta täynnä konsertteja ja esityksiä kaduilla, museoissa ja sisäpihoilla.',
  'feast.independence.name': 'Itsenäisyyspäivä',
  'feast.independence.text': 'Kynttilät ikkunoilla ja ylioppilaiden soihtukulkue Senaatintorille.',
  'feast.lucia.name': 'Lucian päivä',
  'feast.lucia.text': 'Lucia laskeutuu tuomiokirkon portaat valokulkueensa kanssa.',
};
