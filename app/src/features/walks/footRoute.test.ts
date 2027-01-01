import { openTestDb } from '@/db/testDb';

import { fetchFootRoute, parseOsrm } from './footRoute';
import type { Stop } from './snapWalk';
import { walkRoute } from './walkRoutes';

const line: Stop[] = [
  [2.39, 48.86],
  [2.391, 48.861],
  [2.392, 48.862],
];
const stops: Stop[] = [line[0]!, line[2]!];
const osrm = { code: 'Ok', routes: [{ geometry: { coordinates: line } }] };
const ors = {
  features: [
    {
      geometry: { type: 'LineString', coordinates: line },
      properties: { summary: { distance: 200, duration: 150 } },
    },
  ],
};

const fetchMock = jest.fn();
const answer = (body: unknown, ok = true) => Promise.resolve({ ok, json: async () => body });
const urls = () => fetchMock.mock.calls.map(([url]) => String(url));

beforeEach(() => {
  fetchMock.mockReset();
  global.fetch = fetchMock as typeof fetch;
});

test('uses the walking profile of OpenRouteService when the app has a key', async () => {
  fetchMock.mockReturnValue(answer(ors));
  expect(await fetchFootRoute(stops, 'key')).toEqual(line);
  expect(urls()).toEqual([expect.stringContaining('/foot-walking/')]);
});

test('falls back to a server for walkers, never to the car one', async () => {
  fetchMock.mockReturnValueOnce(answer({}, false)).mockReturnValueOnce(answer(osrm));
  expect(await fetchFootRoute(stops, 'key')).toEqual(line);
  expect(urls()[1]).toContain('/routed-foot/route/v1/driving/2.39,48.86;2.392,48.862');
  expect(urls().join()).not.toContain('project-osrm');
});

test('refuses an unusable answer', () => {
  expect(parseOsrm({ code: 'NoRoute' })).toBeNull();
  expect(parseOsrm(null)).toBeNull();
  expect(parseOsrm({ routes: [{ geometry: { coordinates: ['a', 'b'] } }] })).toBeNull();
});

test('asks once for a walk shown twice, then reads it from the phone', async () => {
  const db = openTestDb();
  await db.execAsync('CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)');
  fetchMock.mockReturnValue(answer(osrm));
  expect(await Promise.all([walkRoute(db, stops), walkRoute(db, stops)])).toEqual([line, line]);
  expect(await walkRoute(db, stops)).toEqual(line);
  expect(fetchMock).toHaveBeenCalledTimes(1);
});

test('without network, joins the steps and asks again next time', async () => {
  const db = openTestDb();
  await db.execAsync('CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)');
  fetchMock.mockRejectedValueOnce(new Error('offline')).mockReturnValue(answer(osrm));
  expect(await walkRoute(db, stops)).toEqual(stops);
  expect(await walkRoute(db, stops)).toEqual(line);
});
