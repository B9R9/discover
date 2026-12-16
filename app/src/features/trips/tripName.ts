import { t } from '@/lib/i18n/t';
import { dateLocale } from '../../lib/i18n/language';

export const MAX_TRIP_NAME = 40;

// Spec R8: trimmed, one space between words, no line break nor control character, 40 characters at most.
// Counted in code points: a flag or a family emoji may count for more than one (Hermes has no Intl.Segmenter).
export function cleanTripName(raw: string): string {
  const flat = raw.replace(/[\r\n\t]+/g, ' ').replace(/[\u0000-\u001f\u007f]/g, '');
  const single = flat.replace(/\s+/g, ' ').trim();
  return Array.from(single).slice(0, MAX_TRIP_NAME).join('').trim();
}

export function defaultTripName(startedAt: number, timeZone: string): string {
  const day = new Date(startedAt).toLocaleDateString(dateLocale(), {
    day: 'numeric',
    month: 'long',
    timeZone,
  });
  return t('trips.defaultName', { day });
}
