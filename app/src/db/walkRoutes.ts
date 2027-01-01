import type { Db } from './types';

type Position = [longitude: number, latitude: number];

// One row per walk in the settings table. The steps are the key: moving a step asks for a new route.
const keyOf = (stops: readonly Position[]) => `walkRoute:${JSON.stringify(stops)}`;

export async function getWalkRoute(db: Db, stops: readonly Position[]): Promise<Position[] | null> {
  const row = await db.getFirstAsync<{ value: string }>(
    'SELECT value FROM settings WHERE key = ?',
    [keyOf(stops)],
  );
  // We wrote this JSON ourselves in saveWalkRoute, so its shape is trusted.
  return row ? (JSON.parse(row.value) as Position[]) : null;
}

export async function saveWalkRoute(
  db: Db,
  stops: readonly Position[],
  route: readonly Position[],
): Promise<void> {
  await db.runAsync(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
    [keyOf(stops), JSON.stringify(route)],
  );
}
