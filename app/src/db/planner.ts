import type { Db } from './types';

export type PlannerItemType = 'place' | 'walk' | 'event' | 'feast';

export interface PlannerList {
  id: string;
  cityId: string;
  title: string;
  startDate: string | null;
  endDate: string | null;
  createdAt: number;
}

export interface PlannerItem {
  id: string;
  listId: string;
  dayIndex: number | null;
  itemType: PlannerItemType;
  targetId: string;
  title: string;
  position: number;
  note: string;
  doneAt: number | null;
}

function makeId(prefix: string): string {
  return `${prefix}:${Date.now()}:${Math.random().toString(36).slice(2, 8)}`;
}

export async function listPlannerLists(db: Db, cityId: string): Promise<PlannerList[]> {
  return db.getAllAsync<PlannerList>(
    `SELECT id, city_id AS cityId, title, start_date AS startDate, end_date AS endDate, created_at AS createdAt
     FROM planner_lists
     WHERE city_id = ?
     ORDER BY created_at ASC`,
    [cityId],
  );
}

export async function createPlannerList(
  db: Db,
  input: { cityId: string; title: string; startDate?: string | null; endDate?: string | null },
  now: number = Date.now(),
): Promise<PlannerList> {
  const list: PlannerList = {
    id: makeId('plist'),
    cityId: input.cityId,
    title: input.title.trim(),
    startDate: input.startDate ?? null,
    endDate: input.endDate ?? null,
    createdAt: now,
  };
  await db.runAsync(
    'INSERT INTO planner_lists (id, city_id, title, start_date, end_date, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    [list.id, list.cityId, list.title, list.startDate, list.endDate, list.createdAt],
  );
  return list;
}

export async function ensureDefaultPlannerList(
  db: Db,
  cityId: string,
  defaultTitle: string,
): Promise<PlannerList> {
  const existing = await listPlannerLists(db, cityId);
  if (existing.length > 0) return existing[0]!;
  return createPlannerList(db, { cityId, title: defaultTitle });
}

export async function deletePlannerList(db: Db, listId: string): Promise<void> {
  await db.runAsync('DELETE FROM planner_lists WHERE id = ?', [listId]);
}

export async function listPlannerItems(db: Db, listId: string): Promise<PlannerItem[]> {
  return db.getAllAsync<PlannerItem>(
    `SELECT id, list_id AS listId, day_index AS dayIndex, item_type AS itemType,
            target_id AS targetId, title, position, note, done_at AS doneAt
     FROM planner_items
     WHERE list_id = ?
     ORDER BY COALESCE(day_index, 9999) ASC, position ASC`,
    [listId],
  );
}

export async function addPlannerItem(
  db: Db,
  input: {
    listId: string;
    dayIndex?: number | null;
    itemType: PlannerItemType;
    targetId: string;
    title: string;
    note?: string;
  },
): Promise<PlannerItem> {
  const maxRow = await db.getFirstAsync<{ maxPos: number | null }>(
    'SELECT MAX(position) AS maxPos FROM planner_items WHERE list_id = ?',
    [input.listId],
  );
  const item: PlannerItem = {
    id: makeId('pitem'),
    listId: input.listId,
    dayIndex: input.dayIndex ?? null,
    itemType: input.itemType,
    targetId: input.targetId,
    title: input.title.trim(),
    position: (maxRow?.maxPos ?? -1) + 1,
    note: input.note?.trim() ?? '',
    doneAt: null,
  };
  await db.runAsync(
    `INSERT INTO planner_items
      (id, list_id, day_index, item_type, target_id, title, position, note, done_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      item.id,
      item.listId,
      item.dayIndex,
      item.itemType,
      item.targetId,
      item.title,
      item.position,
      item.note,
      item.doneAt,
    ],
  );
  return item;
}

export async function togglePlannerItemDone(
  db: Db,
  itemId: string,
  done: boolean,
  now: number = Date.now(),
): Promise<void> {
  await db.runAsync('UPDATE planner_items SET done_at = ? WHERE id = ?', [
    done ? now : null,
    itemId,
  ]);
}

export async function movePlannerItemToDay(
  db: Db,
  itemId: string,
  dayIndex: number | null,
): Promise<void> {
  await db.runAsync('UPDATE planner_items SET day_index = ? WHERE id = ?', [dayIndex, itemId]);
}

export async function removePlannerItem(db: Db, itemId: string): Promise<void> {
  await db.runAsync('DELETE FROM planner_items WHERE id = ?', [itemId]);
}

// Reorders items atomically inside one SQLite transaction.
export async function reorderPlannerItems(
  db: Db,
  listId: string,
  orderedIds: readonly string[],
): Promise<void> {
  await db.execAsync('BEGIN');
  try {
    for (const [position, id] of orderedIds.entries()) {
      await db.runAsync('UPDATE planner_items SET position = ? WHERE id = ? AND list_id = ?', [
        position,
        id,
        listId,
      ]);
    }
    await db.execAsync('COMMIT');
  } catch (error) {
    await db.execAsync('ROLLBACK');
    throw error;
  }
}

// Automatically marks planner place items done when discovered in discovered_places.
export async function syncPlannerDoneWithDiscoveries(
  db: Db,
  now: number = Date.now(),
): Promise<void> {
  await db.runAsync(
    `UPDATE planner_items
     SET done_at = ?
     WHERE item_type = 'place'
       AND done_at IS NULL
       AND target_id IN (SELECT place_id FROM discovered_places)`,
    [now],
  );
}
