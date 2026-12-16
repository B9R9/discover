export type Language = 'fr' | 'en';

// Hermes reads the phone's locale through Intl, so no extra native module is needed.
function phoneLocale(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().locale ?? '';
  } catch {
    return '';
  }
}

// French speakers get French; everyone else, Finnish speakers in Helsinki included, gets English.
export function languageOf(locale: string): Language {
  return locale.toLowerCase().startsWith('fr') ? 'fr' : 'en';
}

let current: Language = languageOf(phoneLocale());

export function currentLanguage(): Language {
  return current;
}

export function setLanguage(language: Language): void {
  current = language;
}

// Locale for dates and times, so they read naturally in the chosen language.
export function dateLocale(): string {
  return current === 'fr' ? 'fr-FR' : 'en-GB';
}
