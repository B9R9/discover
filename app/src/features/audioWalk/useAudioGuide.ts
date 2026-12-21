import type { SharedWalk } from '@discover/shared';
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import * as Speech from 'expo-speech';
import type * as Location from 'expo-location';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Vibration } from 'react-native';

import { t } from '@/lib/i18n/t';

import { nextClipEvent, type PlacedClip } from './clipTrigger';
import { fetchClips } from './clipsApi';
import { isNearby } from './nearby';
import { localScenes, type GuideClip } from './scenes';
import { routePosition } from './routeOffset';

export type GuideStatus =
  { kind: 'walking' } | { kind: 'playing'; clip: GuideClip } | { kind: 'manual' } | { kind: 'away' };

function noticeText(clip: GuideClip, meters: number): string {
  const what = clip.safetyTags.map((tag) => t(`audioWalk.tag.${tag}`).toLowerCase()).join(', ');
  return t('audioWalk.notice', { meters, what: what || t('audioWalk.tag.other').toLowerCase() });
}

// The clips of a walk, ordered along it (spec balades-audio), and played as the listener reaches them.
export function useAudioGuide(
  walk: SharedWalk,
  active: boolean,
  fix: Location.LocationObject | null,
) {
  const [clips, setClips] = useState<GuideClip[]>([]);
  const [status, setStatus] = useState<GuideStatus>({ kind: 'walking' });
  const [heard, setHeard] = useState(0);
  const played = useRef(new Set<string>());
  const noticed = useRef(new Set<string>());
  const player = useRef<AudioPlayer | null>(null);
  const walkId = walk.id;
  const [paused, setPaused] = useState(false);
  const [failed, setFailed] = useState(false);
  const [last, setLast] = useState<GuideClip | null>(null);
  const timeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const local = useMemo(() => localScenes(walk), [walk]);

  const ordered = useMemo(() => {
    const pieces = walk?.pieces ?? [];
    return [...local, ...clips]
      .map((clip) => {
        const [longitude, latitude] = clip.position;
        return { clip, offset: routePosition(pieces, { latitude, longitude }).offset };
      })
      .sort((a, b) => a.offset - b.offset);
  }, [clips, local, walk]);

  useEffect(() => {
    let cancelled = false;
    fetchClips(walkId)
      .then((result) => {
        if (!cancelled && result.ok) setClips(result.value);
      })
      .catch(console.warn);
    return () => {
      cancelled = true;
    };
  }, [walkId]);

  const speaking = useRef(false);
  const silence = useRef(Promise.resolve());
  const release = useCallback(() => {
    if (timeout.current) clearTimeout(timeout.current);
    const previous = player.current;
    player.current = null;
    if (speaking.current) {
      speaking.current = false;
      silence.current = Speech.stop().catch(() => {});
    }
    // Arrête la lecture avant de supprimer le player, sinon le fond sonore continue.
    try {
      previous?.pause();
      previous?.remove();
    } catch {
      // Le player est peut-être déjà libéré.
    }
  }, []);

  const play = useCallback(
    (clip: GuideClip) => {
      release();
      setFailed(false);
      setPaused(false);
      setLast(clip);
      const fail = () => {
        release();
        setFailed(true);
        setStatus({ kind: 'manual' });
      };
      try {
        const next = createAudioPlayer(clip.audioUrl);
        player.current = next;
        const finish = () => {
          if (player.current !== next) return;
          speaking.current = false;
          release();
          played.current.add(clip.id);
          setHeard(played.current.size);
          setStatus({ kind: 'walking' });
        };
        const story = clip.story;
        if (story) {
          next.loop = true;
          next.volume = 0.16;
        }
        next.addListener('playbackStatusUpdate', (state) => {
          if (next !== player.current) return;
          if (!story && state.didJustFinish) return finish();
          if (!state.playing || !timeout.current || speaking.current) return;
          clearTimeout(timeout.current);
          timeout.current = null;
          if (!story) return;
          speaking.current = true;
          void silence.current.then(() => {
            if (next !== player.current) return;
            const onError = () => {
              if (next === player.current) fail();
            };
            timeout.current = setTimeout(onError, 150000);
            try {
              Speech.speak(story, {
                language: 'fr-FR',
                rate: 0.94,
                onDone: finish,
                onError,
                onStopped: onError,
              });
            } catch {
              onError();
            }
          });
        });
        timeout.current = setTimeout(() => {
          if (next === player.current) fail();
        }, 15000);
        setStatus({ kind: 'playing', clip });
        next.play();
      } catch {
        fail();
      }
    },
    [release],
  );

  useEffect(() => {
    if (!active) {
      played.current.clear();
      noticed.current.clear();
      setHeard(0);
      setLast(null);
      setPaused(false);
      setFailed(false);
      setStatus({ kind: 'walking' });
      return;
    }
    setAudioModeAsync({ playsInSilentMode: true }).catch(console.warn);
    return release;
  }, [active, release]);

  useEffect(() => {
    if (!active || paused || failed) return;
    if (!fix || Date.now() - fix.timestamp > 30000) {
      if (!player.current) setStatus({ kind: 'manual' });
      return;
    }
    const { coords } = fix;
    const pieces = walk?.pieces ?? [];
    const at = routePosition(pieces, coords);
    const placed: PlacedClip[] = ordered.filter(({ clip }) => typeof clip.audioUrl !== 'number').map(({ clip, offset }) => ({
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
    if (player.current && event?.kind !== 'notice') {
      if (event?.kind !== 'play' || event.clip.kind !== 'safety' || last?.kind === 'safety') return;
    }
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
    const nearby = ordered.find(
      ({ clip }) =>
        typeof clip.audioUrl === 'number' &&
        !played.current.has(clip.id) &&
        isNearby(coords, clip.position, fix.timestamp, Date.now()),
    );
    if (nearby) return play(nearby.clip);
    if (local.length) {
      const precise = (coords.accuracy ?? Infinity) <= 30 && Date.now() - fix.timestamp <= 15000;
      setStatus({ kind: precise ? 'walking' : 'manual' });
      return;
    }
    setStatus({ kind: at.away > 60 ? 'away' : 'walking' });
  }, [active, paused, failed, fix, ordered, walk, play, heard, last, local]);

  return {
    clips: ordered.map(({ clip }) => clip),
    status,
    heard,
    last,
    paused,
    failed,
    play,
    pause: () => {
      if (timeout.current) clearTimeout(timeout.current);
      if (last?.story) release();
      else player.current?.pause();
      setPaused(true);
    },
    resume: () => {
      if (last?.story) return play(last);
      player.current?.play();
      setPaused(false);
    },
  };
}
