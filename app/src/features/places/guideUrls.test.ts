import { GUIDES } from './useGuidePlaces';

const FORBIDDEN_DOMAINS = [
  'timeout.fr',
  'timeout.com',
  'pariszigzag.fr',
  'tripadvisor.',
  'yelp.',
  'thefork.',
  'lafourchette.',
  'booking.com',
  'expedia.',
  'foursquare.',
  'petitfute.',
  'myhelsinki.fi',
  'parisjetaime.com',
];

test('every POI URL is either empty or points directly to an official HTTPS website (never a comparator or listicle)', () => {
  for (const [city, places] of Object.entries(GUIDES)) {
    for (const place of places) {
      if (place.url === '') continue;
      expect([city, place.id, place.url.startsWith('https://')]).toEqual([city, place.id, true]);
      const lower = place.url.toLowerCase();
      for (const domain of FORBIDDEN_DOMAINS) {
        expect([city, place.id, domain, lower.includes(domain)]).toEqual([
          city,
          place.id,
          domain,
          false,
        ]);
      }
    }
  }
});
