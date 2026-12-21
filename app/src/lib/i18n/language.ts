export type Language = 'fr' | 'en' | 'fi' | 'sv';

// Hermes reads the phone's locale through Intl, so no extra native module is needed.
function phoneLocale(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().locale ?? '';
  } catch {
    return '';
  }
}

// Détecte la langue du téléphone : fr, en, fi, sv. Par défaut : en.
export function languageOf(locale: string): Language {
  const l = locale.toLowerCase();
  if (l.startsWith('fr')) return 'fr';
  if (l.startsWith('fi')) return 'fi';
  if (l.startsWith('sv')) return 'sv';
  return 'en';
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
  switch (current) {
    case 'fr':
      return 'fr-FR';
    case 'fi':
      return 'fi-FI';
    case 'sv':
      return 'sv-SE';
    default:
      return 'en-GB';
  }
}
