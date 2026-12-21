import { en } from './en';
import { fr } from './fr';
import { fi } from './fi';
import { sv } from './sv';
import { currentLanguage, type Language } from './language';

export type TranslationKey = keyof typeof fr;

const texts: Record<Language, Record<TranslationKey, string>> = { fr, en, fi, sv };

// Replaces each {name} in the text by params.name.
export function t(key: TranslationKey, params: Record<string, string | number> = {}): string {
  const lang = currentLanguage();
  const dict = texts[lang] ?? texts.en;
  return dict[key].replace(/\{(\w+)\}/g, (match, name: string) =>
    String(params[name] ?? match),
  );
}

export function isTranslationKey(key: string): key is TranslationKey {
  return key in fr;
}
