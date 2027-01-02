import type { SharedWalk, WalkClip } from '@discover/shared';

import { currentLanguage } from '@/lib/i18n/language';

import catalog from './catalog.json';
import catalogParis from './catalogParis.json';
import { narrations } from './narrations';
import scenes from './scenes.json';

export type GuideClip = Omit<WalkClip, 'audioUrl'> & {
  audioUrl: string | number;
  // Read aloud by the phone's voice over the sound.
  story?: string;
  // The sound is already the story, read by a recorded synthetic voice.
  narrated?: boolean;
};

const sounds: number[] = [
  require('../../../assets/audio/hel0.mp3'),
  require('../../../assets/audio/hel1.mp3'),
  require('../../../assets/audio/hel2.mp3'),
  require('../../../assets/audio/hel3.mp3'),
  require('../../../assets/audio/walk0.mp3'),
  require('../../../assets/audio/walk1.mp3'),
  require('../../../assets/audio/walk2.mp3'),
  require('../../../assets/audio/walk3.mp3'),
  require('../../../assets/audio/walk4.mp3'),
  require('../../../assets/audio/walk5.mp3'),
  require('../../../assets/audio/walk6.mp3'),
  require('../../../assets/audio/walk7.mp3'),
  require('../../../assets/audio/walk8.mp3'),
  require('../../../assets/audio/walk9.mp3'),
  require('../../../assets/audio/walk10.mp3'),
  require('../../../assets/audio/walk11.mp3'),
];

// French Helsinki narrations, in the same route/scene order as `sounds` above.
const helsinkiNarrations: number[] = [
  require('../../../assets/audio/helsinki-centre-0.mp3'),
  require('../../../assets/audio/helsinki-centre-1.mp3'),
  require('../../../assets/audio/helsinki-centre-2.mp3'),
  require('../../../assets/audio/helsinki-centre-3.mp3'),
  require('../../../assets/audio/helsinki-architecture-0.mp3'),
  require('../../../assets/audio/helsinki-architecture-1.mp3'),
  require('../../../assets/audio/helsinki-architecture-2.mp3'),
  require('../../../assets/audio/helsinki-architecture-3.mp3'),
  require('../../../assets/audio/helsinki-suomenlinna-0.mp3'),
  require('../../../assets/audio/helsinki-suomenlinna-1.mp3'),
  require('../../../assets/audio/helsinki-suomenlinna-2.mp3'),
  require('../../../assets/audio/helsinki-suomenlinna-3.mp3'),
  require('../../../assets/audio/helsinki-katajanokka-jugend-0.mp3'),
  require('../../../assets/audio/helsinki-katajanokka-jugend-1.mp3'),
  require('../../../assets/audio/helsinki-katajanokka-jugend-2.mp3'),
  require('../../../assets/audio/helsinki-katajanokka-jugend-3.mp3'),
];

const phoneRead = [
  { slug: 'centre', name: "Le centre d'Helsinki, de la gare à la cathédrale", scenes },
  ...catalog,
];

const walks = [...phoneRead, ...catalogParis];

function routeIndex(walk: SharedWalk) {
  if (walk.mine || walk.pseudo !== null) return -1;
  const start = walk.pieces[0]?.[0];
  if (!start) return -1;
  return walks.findIndex((route) => {
    const point = route.scenes[0]!.position;
    return (
      route.name === walk.name &&
      Math.abs(start[0] - point[0]!) < 0.008 &&
      Math.abs(start[1] - point[1]!) < 0.004
    );
  });
}

export function hasScenes(walk: SharedWalk) {
  return routeIndex(walk) >= 0;
}

export function localScenes(walk: SharedWalk): GuideClip[] {
  const index = routeIndex(walk);
  const route = walks[index];
  if (!route) return [];
  const french = currentLanguage() === 'fr';
  return route.scenes.map((scene, i) => {
    const clip = {
      id: route.slug + '-' + i,
      kind: 'description' as const,
      safetyTags: [],
      position: [scene.position[0]!, scene.position[1]!] as [number, number],
      accuracyMeters: 40,
      durationMs: 22000,
      mine: false,
    };
    if (index < phoneRead.length && french && 'story' in scene && typeof scene.story === 'string') {
      return {
        ...clip,
        transcript: scene.fr.split(' · ')[0] + ' · ' + scene.story,
        audioUrl: helsinkiNarrations[index * 4 + i]!,
        narrated: true,
      };
    }
    if (!('story' in scene) || typeof scene.story !== 'string') {
      const sound = (index - phoneRead.length) * 4 + i;
      return {
        ...clip,
        transcript: french ? scene.fr : scene.en,
        audioUrl: narrations[french ? 'fr' : 'en'][sound]!,
        narrated: true,
      };
    }
    return {
      ...clip,
      story: french ? scene.story : undefined,
      transcript: french ? scene.fr.split(' · ')[0] + ' · ' + scene.story : scene.en,
      audioUrl: sounds[index * 4 + i]!,
    };
  });
}
