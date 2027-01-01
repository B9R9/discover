import type { Db } from '@/db/types';
import { getWalkRoute, saveWalkRoute } from '@/db/walkRoutes';

import { fetchFootRoute } from './footRoute';
import type { Stop } from './snapWalk';

// The map and the walks tab ask for the same walks at the same time: one request serves both.
const pending = new Map<string, Promise<Stop[] | null>>();

async function load(db: Db, stops: readonly Stop[]): Promise<Stop[] | null> {
  const saved = await getWalkRoute(db, stops);
  if (saved) return saved;
  const route = await fetchFootRoute(stops);
  if (route) await saveWalkRoute(db, stops, route);
  return route;
}

// Kept on the phone once computed. Without network, straight lines between the steps, asked again next time.
export async function walkRoute(db: Db, stops: Stop[]): Promise<Stop[]> {
  const key = JSON.stringify(stops);
  let request = pending.get(key);
  if (!request) {
    request = load(db, stops).finally(() => pending.delete(key));
    pending.set(key, request);
  }
  return (await request) ?? stops;
}
