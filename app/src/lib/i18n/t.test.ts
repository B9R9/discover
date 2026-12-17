import { en } from './en';
import { fr } from './fr';
import { languageOf, setLanguage } from './language';
import { t, type TranslationKey } from './t';

const placeholders = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort().join(',');

afterEach(() => setLanguage('fr'));

test('t returns the French text for a key', () => {
  setLanguage('fr');
  expect(t('tabs.map')).toBe('Carte');
});

test('t fills the parameters', () => {
  expect(t('distance.meters', { value: 420 })).toBe('420 m');
});

test('t returns the English text when the language is English', () => {
  setLanguage('en');
  expect(t('tabs.map')).toBe('Map');
});

test('French phones get French, every other phone gets English', () => {
  expect(languageOf('fr-FR')).toBe('fr');
  expect(languageOf('fr-CA')).toBe('fr');
  expect(languageOf('fi-FI')).toBe('en');
  expect(languageOf('sv-FI')).toBe('en');
  expect(languageOf('')).toBe('en');
});

test('English has exactly the French keys, with the same placeholders', () => {
  expect(Object.keys(en).sort()).toEqual(Object.keys(fr).sort());
  for (const key of Object.keys(fr) as TranslationKey[]) {
    expect([key, placeholders(en[key])]).toEqual([key, placeholders(fr[key])]);
  }
});
