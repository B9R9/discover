import { existsSync } from 'node:fs';
import { join } from 'node:path';

import { CITIES, CITY_IDS } from '@/features/city/cities';
import { cityWalks, getSharedWalks } from '@/features/demo/demoWalks';

import catalogParis from './catalogParis.json';
import { hasScenes, localScenes } from './scenes';

const audioWalks = (id: (typeof CITY_IDS)[number]) => getSharedWalks(CITIES[id]).filter(hasScenes);

test('each city has four audio walks of four scenes', () => {
  for (const id of CITY_IDS) {
    const walks = audioWalks(id);
    expect(walks).toHaveLength(4);
    for (const walk of walks) expect(localScenes(walk)).toHaveLength(4);
  }
});

test('no two scenes share an id', () => {
  const ids = CITY_IDS.flatMap(audioWalks).flatMap((walk) => localScenes(walk).map((s) => s.id));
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

test('every Paris scene has its texts and its sound', () => {
  catalogParis.forEach((route, i) =>
    route.scenes.forEach((scene, j) => {
      expect(scene.fr).toBe(`${scene.fr.split(' · ')[0]} · ${scene.story}`);
      expect(scene.en).toContain(' · ');
      expect(existsSync(join(__dirname, `../../../assets/audio/par${i * 4 + j}.mp3`))).toBe(true);
    }),
  );
});
