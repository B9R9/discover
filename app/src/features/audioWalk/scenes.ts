import type { SharedWalk, WalkClip } from '@discover/shared';

import { currentLanguage } from '@/lib/i18n/language';

import catalog from './catalog.json';
import catalogParis from './catalogParis.json';
import scenes from './scenes.json';

export type GuideClip = Omit<WalkClip, 'audioUrl'> & { audioUrl: string | number; story?: string };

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
  require('../../../assets/audio/par0.mp3'),
  require('../../../assets/audio/par1.mp3'),
  require('../../../assets/audio/par2.mp3'),
  require('../../../assets/audio/par3.mp3'),
  require('../../../assets/audio/par4.mp3'),
  require('../../../assets/audio/par5.mp3'),
  require('../../../assets/audio/par6.mp3'),
  require('../../../assets/audio/par7.mp3'),
  require('../../../assets/audio/par8.mp3'),
  require('../../../assets/audio/par9.mp3'),
  require('../../../assets/audio/par10.mp3'),
  require('../../../assets/audio/par11.mp3'),
  require('../../../assets/audio/par12.mp3'),
  require('../../../assets/audio/par13.mp3'),
  require('../../../assets/audio/par14.mp3'),
  require('../../../assets/audio/par15.mp3'),
];

const walks = [
  { slug: 'centre', name: "Le centre d'Helsinki, de la gare à la cathédrale", scenes },
  ...catalog,
  ...catalogParis,
];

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
  return route.scenes.map((scene, i) => ({
    id: route.slug + '-' + i,
    kind: 'description',
    safetyTags: [],
    position: [scene.position[0]!, scene.position[1]!],
    accuracyMeters: 40,
    durationMs: 22000,
    story: currentLanguage() === 'fr' ? scene.story : undefined,
    transcript: currentLanguage() === 'fr'
      ? scene.fr.split(' · ')[0] + ' · ' + scene.story
      : scene.en,
    audioUrl: sounds[index * 4 + i]!,
    mine: false,
  }));
}
