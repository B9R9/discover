import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import { useCallback, useEffect, useState } from 'react';

import { AMBIANCE_VOLUME } from './ambiances';

interface PlaybackRequest {
  voiceSource: string | number;
  ambianceSource?: string | number | null;
  playAmbiance?: boolean;
}

let activeCleanup: (() => void) | null = null;

function stopSingleton() {
  const prev = activeCleanup;
  activeCleanup = null;
  prev?.();
}

// Unified singleton audio player: guarantees two narrations never overlap and mixes a real
// ambience loop at 16 % beneath the voice (reused across fr/en/fi).
export function useDetourAudioPlayer() {
  const [playing, setPlaying] = useState(false);

  const stop = useCallback(() => {
    stopSingleton();
    setPlaying(false);
  }, []);

  useEffect(() => {
    return () => {
      stop();
    };
  }, [stop]);

  const play = useCallback(
    ({ voiceSource, ambianceSource = null, playAmbiance = true }: PlaybackRequest) => {
      stopSingleton();
      setAudioModeAsync({ playsInSilentMode: true }).catch(console.warn);

      let voice: AudioPlayer | null = null;
      let ambient: AudioPlayer | null = null;

      const cleanup = () => {
        for (const p of [voice, ambient]) {
          try {
            p?.pause();
            p?.remove();
          } catch {
            // Player already released.
          }
        }
        setPlaying(false);
      };

      try {
        voice = createAudioPlayer(voiceSource);
        if (playAmbiance && ambianceSource !== null) {
          ambient = createAudioPlayer(ambianceSource);
          ambient.loop = true;
          ambient.volume = AMBIANCE_VOLUME;
          ambient.play();
        }
        activeCleanup = cleanup;
        voice.addListener('playbackStatusUpdate', (state) => {
          if (state.didJustFinish) {
            if (activeCleanup === cleanup) activeCleanup = null;
            cleanup();
          }
        });
        setPlaying(true);
        voice.play();
      } catch {
        cleanup();
      }
    },
    [],
  );

  return { playing, play, stop };
}
