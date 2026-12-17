import { useCallback, useEffect, useMemo, useState } from 'react';

import { deletePrivacyZone, listPrivacyZones, type PrivacyZone } from '@/db/privacyZones';
import { listTripPlaces, type Trip } from '@/db/trips';
import type { Db, GeoPoint } from '@/db/types';
import { listPathPoints, type PathPoint } from '@/db/walkedPaths';
import { publishTripWalk } from '@/features/social/walksApi';
import type { TranslationKey } from '@/lib/i18n/t';

import { hideAround } from './privacyZone';
import { buildTripShare, sharePlaces, type SharePlace } from './tripShare';

const HIDE_HERE_SIZE = 800;

export type ShareBlocker = 'tripShare.needPlace' | 'tripShare.needZone' | null;

interface ShareData {
  points: PathPoint[];
  places: SharePlace[];
  zones: PrivacyZone[];
}

async function loadShareData(db: Db, trip: Trip): Promise<ShareData> {
  const [tripPlaces, zones, points] = await Promise.all([
    listTripPlaces(db, trip.id),
    listPrivacyZones(db),
    listPathPoints(db, trip.startedAt, trip.endedAt ?? Date.now()),
  ]);
  return { points, zones, places: sharePlaces(tripPlaces, zones) };
}

const EMPTY: ShareData = { points: [], places: [], zones: [] };

// The sheet's state: what is ticked, the private zones, and the exact share that would leave the phone.
export function useTripShare(db: Db, trip: Trip) {
  const [data, setData] = useState<ShareData>(EMPTY);
  // Every place is ticked at first ("tout le voyage"): the set holds the ones the user unticked.
  const [unticked, setUnticked] = useState<ReadonlySet<string>>(new Set());
  const [withRoute, setWithRoute] = useState(true);
  const [nothingToHide, setNothingToHide] = useState(false);
  const [error, setError] = useState<TranslationKey | null>(null);
  const [done, setDone] = useState(false);
  // Drawn once per sheet, so the preview is the share: the trims do not move each time a box is ticked.
  const [draws] = useState(() => [Math.random(), Math.random()]);
  const { points, places, zones } = data;

  const reload = useCallback(() => loadShareData(db, trip).then(setData), [db, trip]);
  useEffect(() => {
    loadShareData(db, trip).then(setData).catch(console.warn);
  }, [db, trip]);

  const chosen = useMemo(
    () => new Set(places.filter((p) => !p.private && !unticked.has(p.id)).map((p) => p.id)),
    [places, unticked],
  );

  const share = useMemo(() => {
    let i = 0;
    const random = () => draws[i++ % draws.length]!;
    return buildTripShare(points, places, chosen, withRoute, zones, random);
  }, [points, places, chosen, withRoute, zones, draws]);

  const blocker: ShareBlocker =
    share.stops.length === 0
      ? 'tripShare.needPlace'
      : withRoute && zones.length === 0 && !nothingToHide
        ? 'tripShare.needZone'
        : null;

  function toggle(placeId: string) {
    const next = new Set(unticked);
    if (!next.delete(placeId)) next.add(placeId);
    setUnticked(next);
  }
  async function hideHere(here: GeoPoint) {
    await hideAround(db, here, HIDE_HERE_SIZE, null, Date.now());
    await reload();
  }

  async function removeZone(id: number) {
    await deletePrivacyZone(db, id);
    await reload();
  }

  async function publish() {
    if (blocker) return;
    setError(null);
    const result = await publishTripWalk(trip.name, share.pieces, share.stops);
    if (result.ok) setDone(true);
    else setError(result.error);
  }

  return {
    places,
    zones,
    chosen,
    withRoute,
    nothingToHide,
    share,
    blocker,
    error,
    done,
    toggle,
    setWithRoute,
    setNothingToHide,
    hideHere: (here: GeoPoint) => void hideHere(here).catch(console.warn),
    removeZone: (id: number) => void removeZone(id).catch(console.warn),
    publish: () => void publish().catch(console.warn),
  };
}
