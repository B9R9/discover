import { MAX_CLIP_MS, MIN_CLIP_MS } from '@discover/shared';
import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
  useAudioRecorderState,
} from 'expo-audio';
import * as Location from 'expo-location';
import { useCallback, useState } from 'react';

// Spec balades-audio, rule 2: AAC mono at 64 kbit/s, about 240 KB for 30 s.
const CLIP_OPTIONS = { ...RecordingPresets.LOW_QUALITY, numberOfChannels: 1, bitRate: 64_000 };

export interface Fix {
  position: [number, number];
  accuracyMeters: number;
}

export interface RecordedClip {
  uri: string;
  durationMs: number;
}

export type RecordOutcome = RecordedClip | 'too_short' | 'denied' | null;

// Records one clip, stopped by the user or at 30 s, and notes where it was said.
export function useClipRecorder() {
  const recorder = useAudioRecorder(CLIP_OPTIONS);
  const state = useAudioRecorderState(recorder, 250);
  const [fix, setFix] = useState<Fix | null>(null);

  // Stable, so the sheet can note the position once when it opens.
  const locate = useCallback(() => {
    Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Highest })
      .then(({ coords }) =>
        setFix({
          position: [coords.longitude, coords.latitude],
          accuracyMeters: Math.round(coords.accuracy ?? 999),
        }),
      )
      .catch(console.warn);
  }, []);

  async function start(): Promise<'started' | 'denied'> {
    if (!(await requestRecordingPermissionsAsync()).granted) return 'denied';
    await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
    await recorder.prepareToRecordAsync();
    recorder.record();
    return 'started';
  }

  async function stop(): Promise<RecordOutcome> {
    if (!recorder.getStatus().isRecording) return null;
    const durationMs = Math.min(MAX_CLIP_MS, recorder.getStatus().durationMillis);
    await recorder.stop();
    await setAudioModeAsync({ allowsRecording: false });
    const uri = recorder.uri;
    if (!uri) return null;
    return durationMs < MIN_CLIP_MS ? 'too_short' : { uri, durationMs };
  }

  return {
    fix,
    recording: state.isRecording,
    elapsedMs: state.durationMillis,
    locate,
    start,
    stop,
  };
}
