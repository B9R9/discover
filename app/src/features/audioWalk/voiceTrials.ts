import { FEATURES } from '@/features/flags/features';
import type { TranslationKey } from '@/lib/i18n/t';

// Temporary: recordings to compare Chatterbox (local) with ElevenLabs before recording Helsinki.
export interface VoiceTrial {
  label: TranslationKey;
  sound: number;
}

export const voiceTrials: VoiceTrial[] = FEATURES.voiceTrials
  ? [
      { label: 'voiceTrials.stationFr', sound: require('../../../assets/audio/cbx_gare_fr.mp3') },
      { label: 'voiceTrials.stationFi', sound: require('../../../assets/audio/cbx_gare_fi.mp3') },
      {
        label: 'voiceTrials.notreDameChatterbox',
        sound: require('../../../assets/audio/cbx_notre_dame_fr.mp3'),
      },
      { label: 'voiceTrials.notreDameAurore', sound: require('../../../assets/audio/parfr0.mp3') },
    ]
  : [];
