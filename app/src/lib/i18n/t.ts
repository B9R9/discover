import { en } from './en';
import { fr } from './fr';
import { currentLanguage, type Language } from './language';

export type TranslationKey = keyof typeof fr;

const texts: Record<Language, Record<TranslationKey, string>> = { fr, en };

// Replaces each {name} in the text by params.name.
export function t(key: TranslationKey, params: Record<string, string | number> = {}): string {
  return texts[currentLanguage()][key].replace(/\{(\w+)\}/g, (match, name: string) =>
    String(params[name] ?? match),
  );
}

export function isTranslationKey(key: string): key is TranslationKey {
  return key in fr;
}
