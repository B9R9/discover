import type { Db } from './types';

export type TasteWeight = -1 | 1;

export interface TastePreference {
  key: string;
  weight: TasteWeight;
  updatedAt: number;
}

export async function listTastePreferences(db: Db): Promise<TastePreference[]> {
  return db.getAllAsync<TastePreference>(
    'SELECT key, weight, updated_at AS updatedAt FROM taste_preferences ORDER BY key ASC',
    [],
  );
}

export async function setTastePreference(
  db: Db,
  key: string,
  weight: TasteWeight,
  now: number = Date.now(),
): Promise<void> {
  await db.runAsync(
    `INSERT INTO taste_preferences (key, weight, updated_at)
     VALUES (?, ?, ?)
     ON CONFLICT(key) DO UPDATE SET weight = excluded.weight, updated_at = excluded.updated_at`,
    [key, weight, now],
  );
}

export async function removeTastePreference(db: Db, key: string): Promise<void> {
  await db.runAsync('DELETE FROM taste_preferences WHERE key = ?', [key]);
}
