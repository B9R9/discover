import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import * as Speech from 'expo-speech';
import { useCallback, useEffect, useState } from 'react';

import catalogParis from '@/features/audioWalk/catalogParis.json';
import { narrations } from '@/features/audioWalk/narrations';
import { distanceMeters } from '@/lib/geo';
import { currentLanguage, type Language } from '@/lib/i18n/language';

import type { ResolvedPlaceDetails } from './guideText';

const RECORDED_MATCH_METERS = 85;

function speechLocale(lang: Language): string {
  switch (lang) {
    case 'fr':
      return 'fr-FR';
    case 'fi':
      return 'fi-FI';
    case 'sv':
      return 'sv-SE';
    default:
      return 'en-US';
  }
}

// Finds a recorded audio track when the POI matches one of the recorded Paris audio scenes.
export function recordedTrackForPlace(
  details: Pick<ResolvedPlaceDetails, 'latitude' | 'longitude'>,
  lang: Language,
): number | null {
  if (lang !== 'fr' && lang !== 'en') return null;
  const scenes = catalogParis.flatMap((route) => route.scenes);
  for (let i = 0; i < scenes.length; i++) {
    const pos = scenes[i]?.position;
    if (!pos) continue;
    const dist = distanceMeters(details, { longitude: pos[0]!, latitude: pos[1]! });
    if (dist <= RECORDED_MATCH_METERS) {
      return narrations[lang][i] ?? null;
    }
  }
  return null;
}

export function buildSpokenPoiText(details: ResolvedPlaceDetails): string {
  const parts = [details.name, details.longDescription];
  if (details.history?.unusual) parts.push(details.history.unusual);
  if (details.tips) parts.push(details.tips);
  return parts.filter(Boolean).join('. ');
}

let activeStopper: (() => void) | null = null;

function stopGlobalAudio() {
  const prev = activeStopper;
  activeStopper = null;
  prev?.();
}

// Plays or stops the audio narrative of a POI (recorded track when available, speech synthesis otherwise).
export function usePoiAudio(details: ResolvedPlaceDetails | null) {
  const [playing, setPlaying] = useState(false);

  const stop = useCallback(() => {
    stopGlobalAudio();
    setPlaying(false);
  }, []);

  useEffect(() => {
    return () => {
      stop();
    };
  }, [details?.id, stop]);

  const toggle = useCallback(() => {
    if (!details) return;
    if (playing) {
      stop();
      return;
    }
    stopGlobalAudio();
    const lang = currentLanguage();
    const recorded = recordedTrackForPlace(details, lang);

    if (recorded !== null) {
      let player: AudioPlayer | null = null;
      try {
        setAudioModeAsync({ playsInSilentMode: true }).catch(console.warn);
        player = createAudioPlayer(recorded);
        const current = player;
        const cleanup = () => {
          try {
            current.pause();
            current.remove();
          } catch {
            // Player already released.
          }
          setPlaying(false);
        };
        activeStopper = cleanup;
        current.addListener('playbackStatusUpdate', (state) => {
          if (state.didJustFinish) {
            if (activeStopper === cleanup) activeStopper = null;
            cleanup();
          }
        });
        setPlaying(true);
        current.play();
        return;
      } catch {
        player?.remove();
      }
    }

    const done = () => {
      if (activeStopper === stopSpeech) activeStopper = null;
      setPlaying(false);
    };
    const stopSpeech = () => {
      Speech.stop().catch(() => {});
      setPlaying(false);
    };
    activeStopper = stopSpeech;
    setPlaying(true);
    Speech.speak(buildSpokenPoiText(details), {
      language: speechLocale(lang),
      rate: 0.98,
      onDone: done,
      onStopped: done,
      onError: done,
    });
  }, [details, playing, stop]);

  return { playing, toggle, stop };
}
