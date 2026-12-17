export const IMPORT_RANGES = ['week', 'month', 'year'] as const;
export type ImportRange = (typeof IMPORT_RANGES)[number];

const DAY = 24 * 3_600_000;
const DAYS: Record<ImportRange, number> = { week: 7, month: 30, year: 365 };

export function rangeStart(range: ImportRange, now: number): number {
  return now - DAYS[range] * DAY;
}
