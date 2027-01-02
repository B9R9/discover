import { existsSync } from 'node:fs';
import { join } from 'node:path';

import { CITIES, AUDIO_CITY_IDS } from '@/features/city/cities';
import { cityWalks, getSharedWalks } from '@/features/demo/demoWalks';

import catalogParis from './catalogParis.json';
import { narrations } from './narrations';
import { hasScenes, localScenes } from './scenes';

const audioWalks = (id: (typeof AUDIO_CITY_IDS)[number]) =>
  getSharedWalks(CITIES[id]).filter(hasScenes);

test('each audio city has four audio walks of four scenes', () => {
  for (const id of AUDIO_CITY_IDS) {
    const walks = audioWalks(id);
    expect(walks).toHaveLength(4);
    for (const walk of walks) expect(localScenes(walk)).toHaveLength(4);
  }
});

test('no two scenes share an id', () => {
  const ids = AUDIO_CITY_IDS.flatMap(audioWalks).flatMap((walk) =>
    localScenes(walk).map((s) => s.id),
  );
  expect(new Set(ids).size).toBe(ids.length);
});

test('Paris scenes sit on the steps of their walk, in order', () => {
  for (const route of catalogParis) {
    const walk = cityWalks(CITIES.paris).find((item) => item.walk.name === route.name)?.walk;
    const steps = route.scenes.map((scene) =>
      walk!.waypoints.findIndex((step) => String(step) === String(scene.position)),
    );
    expect(steps[0]).toBe(0);
    expect(steps).toEqual([...new Set(steps)].sort((a, b) => a - b));
  }
});

test('every Paris scene has its texts and a recorded voice in both languages', () => {
  expect(narrations.fr).toHaveLength(16);
  expect(narrations.en).toHaveLength(16);
  catalogParis.forEach((route, i) =>
    route.scenes.forEach((scene, j) => {
      expect(scene.fr).toContain(' · ');
      expect(scene.en).toContain(' · ');
      for (const language of ['fr', 'en']) {
        const file = `../../../assets/audio/par${language}${i * 4 + j}.mp3`;
        expect(existsSync(join(__dirname, file))).toBe(true);
      }
    }),
  );
});

test('Helsinki and Paris stories are recorded, the phone does not read them over a sound', () => {
  for (const walk of audioWalks('paris')) {
    for (const scene of localScenes(walk)) {
      expect(scene.narrated).toBe(true);
      expect(scene.story).toBeUndefined();
      expect(scene.audioUrl).toBeDefined();
    }
  }
  for (const walk of audioWalks('helsinki')) {
    for (const scene of localScenes(walk)) {
      expect(scene.narrated).toBe(true);
      expect(scene.story).toBeUndefined();
      expect(scene.audioUrl).toBeDefined();
      const separator = scene.id.lastIndexOf('-');
      const slug = scene.id.slice(0, separator);
      const sceneIndex = scene.id.slice(separator + 1);
      expect(
        existsSync(join(__dirname, `../../../assets/audio/helsinki-${slug}-${sceneIndex}.mp3`)),
      ).toBe(true);
    }
  }
});
