import { useRef, useState } from 'react';

import { listCachedAreas } from '@/db/areasCache';
import { listImportedAssetIds, recordImportedDiscoveries } from '@/db/galleryImport';
import { listPlacesWithDiscovery } from '@/db/placesCache';
import type { Db } from '@/db/types';
import { findArea } from '@/features/places/findArea';

import { rangeStart, type ImportRange } from './importRanges';
import { buildProposals, type ImportResult } from './proposals';
import {
  askGalleryAccess,
  checkGalleryAccess,
  readGalleryPhotos,
  type GalleryAccess,
} from './readGallery';

export type ImportStep =
  | { kind: 'closed' }
  | { kind: 'intro'; access: GalleryAccess }
  | { kind: 'range' }
  | { kind: 'reading'; read: number }
  | { kind: 'review'; result: ImportResult; checked: ReadonlySet<string> }
  | { kind: 'done'; count: number }
  | { kind: 'failed' };

async function scan(
  db: Db,
  range: ImportRange,
  onRead: (n: number) => void,
  isStopped: () => boolean,
) {
  const now = Date.now();
  const photos = await readGalleryPhotos(rangeStart(range, now), now, onRead, isStopped);
  const [places, areas, imported] = await Promise.all([
    listPlacesWithDiscovery(db),
    listCachedAreas(db),
    listImportedAssetIds(db),
  ]);
  return buildProposals(photos, places, (point) => findArea(point, areas) !== null, imported);
}

// Drives the import, step by step. Nothing is discovered until validate() runs on what the user ticked.
export function useGalleryImport(db: Db, onDiscovered: () => void) {
  const [step, setStep] = useState<ImportStep>({ kind: 'closed' });
  const stopped = useRef(false);

  async function open() {
    const access = await checkGalleryAccess();
    setStep(access === 'granted' ? { kind: 'range' } : { kind: 'intro', access });
  }

  async function allow() {
    const access = await askGalleryAccess();
    setStep(access === 'granted' ? { kind: 'range' } : { kind: 'intro', access });
  }

  async function start(range: ImportRange) {
    stopped.current = false;
    setStep({ kind: 'reading', read: 0 });
    try {
      const result = await scan(
        db,
        range,
        (read) => setStep({ kind: 'reading', read }),
        () => stopped.current,
      );
      setStep({ kind: 'review', result, checked: new Set() });
    } catch (error) {
      console.warn(error);
      setStep({ kind: 'failed' });
    }
  }

  function toggle(placeId: string) {
    if (step.kind !== 'review') return;
    const checked = new Set(step.checked);
    if (!checked.delete(placeId)) checked.add(placeId);
    setStep({ ...step, checked });
  }

  function checkAll() {
    if (step.kind !== 'review') return;
    setStep({ ...step, checked: new Set(step.result.proposals.map((p) => p.place.id)) });
  }

  async function validate() {
    if (step.kind !== 'review') return;
    const chosen = step.result.proposals.filter((p) => step.checked.has(p.place.id));
    await recordImportedDiscoveries(
      db,
      chosen.map(({ place, cover }) => ({
        placeId: place.id,
        assetId: cover.assetId,
        uri: cover.uri,
        position: cover.position,
        accuracy: cover.accuracyMeters,
        takenAt: cover.takenAt,
      })),
    );
    setStep({ kind: 'done', count: chosen.length });
    onDiscovered();
  }

  return {
    step,
    open: () => void open().catch(console.warn),
    allow: () => void allow().catch(console.warn),
    start: (range: ImportRange) => void start(range),
    stop: () => {
      stopped.current = true;
    },
    toggle,
    checkAll,
    validate: () => void validate().catch(console.warn),
    close: () => setStep({ kind: 'closed' }),
  };
}

export type GalleryImport = ReturnType<typeof useGalleryImport>;
