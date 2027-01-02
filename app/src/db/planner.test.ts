import { migrate } from './migrations';
import {
  addPlannerItem,
  createPlannerList,
  deletePlannerList,
  ensureDefaultPlannerList,
  listPlannerItems,
  listPlannerLists,
  movePlannerItemToDay,
  reorderPlannerItems,
  syncPlannerDoneWithDiscoveries,
  togglePlannerItemDone,
} from './planner';
import { openTestDb } from './testDb';

describe('planner SQLite CRUD', () => {
  it('creates lists, adds items, moves to days, reorders and toggles done', async () => {
    const db = openTestDb();
    await migrate(db);

    const list = await ensureDefaultPlannerList(db, 'helsinki', 'Week-end à Helsinki');
    expect(list.cityId).toBe('helsinki');
    expect((await listPlannerLists(db, 'helsinki')).length).toBe(1);

    const a = await addPlannerItem(db, {
      listId: list.id,
      itemType: 'place',
      targetId: 'hel-1',
      title: 'Oodi',
    });
    const b = await addPlannerItem(db, {
      listId: list.id,
      itemType: 'walk',
      targetId: 'walk-1',
      title: 'Design walk',
    });

    await movePlannerItemToDay(db, a.id, 1);
    await movePlannerItemToDay(db, b.id, 1);
    await reorderPlannerItems(db, list.id, [b.id, a.id]);

    let items = await listPlannerItems(db, list.id);
    expect(items.map((i) => i.id)).toEqual([b.id, a.id]);
    expect(items[0]?.dayIndex).toBe(1);

    await togglePlannerItemDone(db, a.id, true, 12345);
    items = await listPlannerItems(db, list.id);
    expect(items.find((i) => i.id === a.id)?.doneAt).toBe(12345);

    const second = await createPlannerList(db, { cityId: 'helsinki', title: 'S’il pleut' });
    await deletePlannerList(db, second.id);
    expect((await listPlannerLists(db, 'helsinki')).length).toBe(1);
  });

  it('auto-marks planner place items done when discovered', async () => {
    const db = openTestDb();
    await migrate(db);

    await db.runAsync(
      "INSERT INTO photos (id, uri, latitude, longitude, accuracy, taken_at) VALUES (1, 'file:///p.jpg', 60.17, 24.94, 5, 1)",
      [],
    );
    await db.runAsync(
      "INSERT INTO discovered_places (place_id, discovered_at, path, photo_id) VALUES ('hel-1', 100, '[]', 1)",
      [],
    );

    const list = await createPlannerList(db, { cityId: 'helsinki', title: 'À faire' });
    await addPlannerItem(db, {
      listId: list.id,
      itemType: 'place',
      targetId: 'hel-1',
      title: 'Oodi',
    });

    await syncPlannerDoneWithDiscoveries(db, 999);
    const items = await listPlannerItems(db, list.id);
    expect(items[0]?.doneAt).toBe(999);
  });
});
