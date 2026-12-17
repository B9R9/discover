import type { SharedWalk, WalkClip } from '@discover/shared';
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import * as Location from 'expo-location';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Vibration } from 'react-native';

import { TRACKING_OPTIONS } from '@/features/location/tracking';
import { t } from '@/lib/i18n/t';

import { nextClipEvent, type PlacedClip } from './clipTrigger';
import { fetchClips } from './clipsApi';
import { routePosition } from './routeOffset';

export type GuideStatus =
  { kind: 'walking' } | { kind: 'playing'; clip: WalkClip } | { kind: 'manual' } | { kind: 'away' };

function noticeText(clip: WalkClip, meters: number): string {
  const what = clip.safetyTags.map((tag) => t(`audioWalk.tag.${tag}`).toLowerCase()).join(', ');
  return t('audioWalk.notice', { meters, what: what || t('audioWalk.tag.other').toLowerCase() });
}

// The clips of a walk, ordered along it (spec balades-audio), and played as the listener reaches them.
export function useAudioGuide(walk: SharedWalk | null, active: boolean) {
  const [clips, setClips] = useState<WalkClip[]>([]);
  const [status, setStatus] = useState<GuideStatus>({ kind: 'walking' });
  const [heard, setHeard] = useState(0);
  const played = useRef(new Set<string>());
  const noticed = useRef(new Set<string>());
  const player = useRef<AudioPlayer | null>(null);
  const walkId = walk?.id;

  const ordered = useMemo(() => {
    const pieces = walk?.pieces ?? [];
    return clips
      .map((clip) => {
        const [longitude, latitude] = clip.position;
        return { clip, offset: routePosition(pieces, { latitude, longitude }).offset };
      })
      .sort((a, b) => a.offset - b.offset);
  }, [clips, walk]);

  useEffect(() => {
    if (!walkId) return;
    fetchClips(walkId)
      .then((result) => setClips(result.ok ? result.value : []))
      .catch(console.warn);
  }, [walkId]);

  function play(clip: WalkClip) {
    player.current?.remove();
    const next = createAudioPlayer(clip.audioUrl);
    player.current = next;
    next.play();
    played.current.add(clip.id);
    setHeard(played.current.size);
    setStatus({ kind: 'playing', clip });
  }

  // The latest version of the handler, read by the location callback without re-subscribing.
  const onFix = useRef<(fix: Location.LocationObject) => void>(() => {});
  useEffect(() => {
    onFix.current = ({ coords }) => {
      if (player.current?.playing) return;
      const pieces = walk?.pieces ?? [];
      const at = routePosition(pieces, coords);
      const placed: PlacedClip[] = ordered.map(({ clip, offset }) => ({
        id: clip.id,
        kind: clip.kind,
        offset,
      }));
      const event = nextClipEvent(
        placed,
        { offset: at.offset, away: at.away, accuracy: coords.accuracy ?? 999 },
        played.current,
        noticed.current,
      );
      const byId = (id: string) => ordered.find(({ clip }) => clip.id === id)?.clip;
      if (event?.kind === 'manual') return setStatus({ kind: 'manual' });
      if (event?.kind === 'notice') {
        const clip = byId(event.clip.id);
        noticed.current.add(event.clip.id);
        Vibration.vibrate(300);
        if (clip) AccessibilityInfo.announceForAccessibility(noticeText(clip, event.meters));
        return;
      }
      if (event?.kind === 'play') {
        const clip = byId(event.clip.id);
        if (clip) play(clip);
        return;
      }
      setStatus({ kind: at.away > 60 ? 'away' : 'walking' });
    };
  });

  useEffect(() => {
    if (!active) return;
    let subscription: Location.LocationSubscription | undefined;
    let stopped = false;
    setAudioModeAsync({ playsInSilentMode: true }).catch(console.warn);
    Location.watchPositionAsync(TRACKING_OPTIONS, (fix) => onFix.current(fix))
      .then((watcher) => {
        if (stopped) watcher.remove();
        else subscription = watcher;
      })
      .catch(console.warn);
    return () => {
      stopped = true;
      subscription?.remove();
      player.current?.remove();
      player.current = null;
    };
  }, [active]);

  const current = status.kind === 'playing' ? status.clip : null;
  return {
    clips: ordered.map(({ clip }) => clip),
    status,
    heard,
    replay: () => current && play(current),
    pause: () => player.current?.pause(),
    resume: () => player.current?.play(),
  };
}
