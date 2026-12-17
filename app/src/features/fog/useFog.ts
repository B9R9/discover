import { useCallback, useEffect, useRef, useState } from 'react';

import { countDiscoveries, listDiscoveredPositions } from '@/db/discoveries';
import { getSetting } from '@/db/settings';
import { listTrips } from '@/db/trips';
import { filterTest, withExistingTrips } from '@/features/filters/mapFilter';
import type { Db, GeoPoint } from '@/db/types';
import { listPathPoints, type PathPoint } from '@/db/walkedPaths';

import { placeShapes, walkLines, walkShapes } from './fogArea';
import { FogGrid } from './fogGrid';
import type { Position } from './shapes';

// The background task writes to SQLite from outside React, so the map reads new rows on a timer.
const REFRESH_MS = 5000;

export interface FogData {
  fog: GeoJSON.MultiPolygon;
  edges: GeoJSON.MultiLineString;
  walked: GeoJSON.MultiLineString;
  // Places discovered since the map opened: their fog dissipates with an animation.
  fresh: GeoPoint[];
}

const EMPTY: FogData = {
  fog: new FogGrid().fog(),
  edges: { type: 'MultiLineString', coordinates: [] },
  walked: { type: 'MultiLineString', coordinates: [] },
  fresh: [],
};

// Returns the fog, and a function that reads new rows right away (after a photo, without waiting for the timer).
export function useFog(db: Db): [FogData, () => void] {
  const [data, setData] = useState(EMPTY);
  const wake = useRef(() => {});

  useEffect(() => {
    let grid = new FogGrid();
    let range = 0;
    let filterKey = '';
    let lines: Position[][] = [];
    let lastPoint: PathPoint | undefined;
    let nextDiscoveryAt = 0;
    let drawnDiscoveries = 0;
    let loaded = false;
    let running = false;
    let wokenWhileRunning = false;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    // ponytail: the first refresh rebuilds everything from SQLite; cache the tiles in SQLite if startup gets slow.
    async function refresh() {
      const total = await countDiscoveries(db);
      let places = await listDiscoveredPositions(db, nextDiscoveryAt);
      // Fewer rows than drawn plus new: a discovery was deleted. The grid only grows, so start over.
      // Same when the lantern range changed in the settings: every walk is redrawn from its points.
      const currentRange = await getSetting(db, 'lanternRange');
      // Under a map filter, the fog opens only around what it keeps (spec filtres-carte, R10).
      const trips = await listTrips(db);
      const filter = withExistingTrips(await getSetting(db, 'mapFilter'), trips);
      const keep = filterTest(filter, trips, Date.now());
      const rebuild =
        total < drawnDiscoveries + places.length ||
        currentRange !== range ||
        keep.key !== filterKey;
      range = currentRange;
      filterKey = keep.key;
      if (rebuild) {
        grid = new FogGrid();
        lines = [];
        lastPoint = undefined;
        places = await listDiscoveredPositions(db, 0);
        drawnDiscoveries = 0;
      }
      const points = await listPathPoints(db, lastPoint ? lastPoint.recordedAt + 1 : 0);
      if (stopped || (!rebuild && places.length === 0 && points.length === 0)) return;
      drawnDiscoveries += places.length;
      // Starting from the last known point links the new rows to the walk already drawn.
      const walk = (lastPoint && points.length > 0 ? [lastPoint, ...points] : points).filter(
        (point) => keep.point(point.recordedAt),
      );
      const shown = places.filter(keep.discovery);
      grid.add([...placeShapes(shown), ...walkShapes(walk, range)]);
      lines.push(...walkLines(walk));
      lastPoint = points.at(-1) ?? lastPoint;
      const lastPlace = places.at(-1);
      if (lastPlace) nextDiscoveryAt = lastPlace.discoveredAt + 1;
      setData((previous) => ({
        fog: grid.fog(),
        edges: grid.edges(),
        walked: { type: 'MultiLineString', coordinates: [...lines] },
        fresh: rebuild ? [] : loaded && shown.length > 0 ? shown : previous.fresh,
      }));
    }

    // A timeout chain, not an interval: two refreshes must never read the same rows.
    function loop() {
      clearTimeout(timer);
      running = true;
      refresh()
        .catch((error: unknown) => console.warn('Fog refresh failed', error))
        .finally(() => {
          running = false;
          loaded = true;
          if (!stopped) timer = setTimeout(loop, wokenWhileRunning ? 0 : REFRESH_MS);
          wokenWhileRunning = false;
        });
    }

    wake.current = () => {
      if (running) wokenWhileRunning = true;
      else if (!stopped) loop();
    };
    loop();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [db]);

  const refreshNow = useCallback(() => wake.current(), []);
  return [data, refreshNow];
}
