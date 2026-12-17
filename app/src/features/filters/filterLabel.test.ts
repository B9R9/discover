import type { Trip } from '@/db/trips';

import { criteriaCount, filterLabel } from './filterLabel';
import { NO_TRIP } from './mapFilter';

const trip: Trip = {
  id: 'trip:1',
  name: 'Week-end à Suomenlinna',
  status: 'ended',
  startedAt: 0,
  startedTz: 'Europe/Helsinki',
  endedAt: 1,
};

test('says what the map shows', () => {
  expect(filterLabel({ trips: ['trip:1'], period: 'all' }, [trip])).toBe(
    'Tu vois : Week-end à Suomenlinna',
  );
  expect(filterLabel({ trips: ['trip:1', NO_TRIP], period: 'week' }, [trip])).toBe(
    'Tu vois : 2 voyages, 7 derniers jours',
  );
  expect(criteriaCount({ trips: [NO_TRIP], period: 'today' })).toBe(2);
});
