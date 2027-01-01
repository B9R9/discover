import type { SharedWalk } from '@discover/shared';
import { useEffect, useMemo, useState } from 'react';

import { fetchClips } from './clipsApi';
import { routePosition } from './routeOffset';
import { localScenes, type GuideClip } from './scenes';

export interface RoutedClip {
  clip: GuideClip;
  // Meters along the walk.
  offset: number;
}

const NONE: GuideClip[] = [];

// The place a clip is about: its text starts with it ("Oodi · …").
export function clipTitle(clip: GuideClip): string {
  return clip.transcript.split(' · ')[0]!;
}

// The clips of a walk in the order they are reached (spec balades-audio).
export function routedClips(
  walk: SharedWalk,
  published: readonly GuideClip[] = NONE,
): RoutedClip[] {
  return [...localScenes(walk), ...published]
    .map((clip) => {
      const [longitude, latitude] = clip.position;
      return { clip, offset: routePosition(walk.pieces, { latitude, longitude }).offset };
    })
    .sort((a, b) => a.offset - b.offset);
}

// Read once per screen and handed to both the map and the audio panel, so their numbers always agree.
export function useWalkClips(walk: SharedWalk | null): RoutedClip[] {
  const [fetched, setFetched] = useState<{ walkId: string; clips: GuideClip[] } | null>(null);
  const walkId = walk?.id ?? null;

  useEffect(() => {
    if (walkId === null) return;
    let cancelled = false;
    fetchClips(walkId)
      .then((result) => {
        if (!cancelled && result.ok) setFetched({ walkId, clips: result.value });
      })
      .catch(console.warn);
    return () => {
      cancelled = true;
    };
  }, [walkId]);

  const published = fetched && fetched.walkId === walkId ? fetched.clips : NONE;
  return useMemo(() => (walk ? routedClips(walk, published) : []), [walk, published]);
}
