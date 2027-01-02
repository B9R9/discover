import { en } from './en';
import { fi } from './fi';
import { fr } from './fr';
import { languageOf, setLanguage } from './language';
import { sv } from './sv';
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

test('detects fr, fi, sv and falls back to English for other locales', () => {
  expect(languageOf('fr-FR')).toBe('fr');
  expect(languageOf('fr-CA')).toBe('fr');
  expect(languageOf('fi-FI')).toBe('fi');
  expect(languageOf('sv-FI')).toBe('sv');
  expect(languageOf('de-DE')).toBe('en');
  expect(languageOf('')).toBe('en');
});

test('English has all French keys, and translated fi/sv keys keep matching placeholders without crashing on fallback', () => {
  expect(Object.keys(en).sort()).toEqual(Object.keys(fr).sort());
  for (const key of Object.keys(fr) as TranslationKey[]) {
    expect(['en', key, placeholders(en[key])]).toEqual(['en', key, placeholders(fr[key])]);
  }
  const mismatches: string[] = [];
  for (const [name, dict] of [
    ['fi', fi],
    ['sv', sv],
  ] as const) {
    const partial = dict as Partial<Record<TranslationKey, string>>;
    for (const key of Object.keys(partial) as TranslationKey[]) {
      const val = partial[key];
      if (key in fr && typeof val === 'string' && placeholders(val) !== placeholders(fr[key])) {
        mismatches.push(`${name}:${key} (${placeholders(val)} != ${placeholders(fr[key])})`);
      }
    }
  }
  expect(mismatches).toEqual([]);
  setLanguage('fi');
  expect(t('settings.version')).toBe('Versio');
});
