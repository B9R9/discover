import { categoryLabel, formatDistance, formatWalkDuration, ticketDate } from './format';
import { setLanguage } from './i18n/language';

test('formats distances the French way', () => {
  expect(formatDistance(423)).toBe('420 m');
  expect(formatDistance(1650)).toBe('1,7 km');
});

test('formats a walk duration in minutes', () => {
  expect(formatWalkDuration(1188)).toBe('20 min à pied');
  expect(formatWalkDuration(10)).toBe('1 min à pied');
});

test('falls back to a generic label for an unknown category', () => {
  expect(categoryLabel('culture')).toBe('Culture');
  expect(categoryLabel('volcano')).toBe('Lieu');
  expect(categoryLabel(null)).toBe('Lieu');
});

test('English uses a decimal point and English weekdays', () => {
  setLanguage('en');
  try {
    expect(formatDistance(1650)).toBe('1.7 km');
    expect(ticketDate('2026-11-07T10:00:00').weekday).toBe('SAT');
  } finally {
    setLanguage('fr');
  }
});

test('French weekdays are three capital letters', () => {
  expect(ticketDate('2026-11-07T10:00:00').weekday).toBe('SAM');
});
