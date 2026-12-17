import assert from 'node:assert/strict';
import { test } from 'node:test';

import { fakeWalkClips } from './fakeWalkClips.ts';
import {
  fakeComments,
  fakeEvents,
  fakeMaps,
  fakePlaceShares,
  fakePosts,
  fakeSessions,
  fakeSocial,
  fakeSpots,
  fakeStorage,
  fakeWalks,
} from './fakeSocial.ts';
import { route, type Reply, type Services } from './routes.ts';

function setup() {
  const social = fakeSocial();
  const walks = fakeWalks();
  const authors = new Map<string, string>();
  const audio = fakeStorage();
  const services: Services = {
    store: { listAreas: () => Promise.resolve([]), listPlaces: () => Promise.resolve(null) },
    social,
    posts: fakePosts(),
    maps: fakeMaps(),
    spots: fakeSpots(),
    walks,
    placeShares: fakePlaceShares(social),
    events: fakeEvents(),
    comments: fakeComments(),
    storage: null,
    audioStorage: audio.storage,
    clips: fakeWalkClips((walkId) => authors.get(walkId) ?? null),
    auth: fakeSessions,
  };
  const as = (user: string, method: string, pathname: string, body?: unknown): Promise<Reply> =>
    route({ method, pathname, authorization: `Bearer token-${user}`, body }, services);
  async function walkOf(user: string): Promise<string> {
    const created = await as(user, 'POST', '/walks', {
      name: 'Tour du port',
      path: [
        [24.95, 60.16],
        [24.95, 60.17],
      ],
    });
    const id = (created.body as { id: string }).id;
    authors.set(id, user);
    return id;
  }
  return { as, walkOf, removed: audio.removed };
}

const clip = {
  position: [24.95, 60.165],
  accuracyMeters: 8.4,
  kind: 'safety',
  safetyTags: ['crossing', 'crossing'],
  durationMs: 12_000,
  transcript: '  Passage piéton sans feu, on entend les voitures venir de la gauche. ',
};

test('the author adds a clip, it is listed once its file is uploaded', async () => {
  const { as, walkOf } = await setup();
  const walk = await walkOf('a');
  const created = await as('a', 'POST', `/walks/${walk}/clips`, clip);
  assert.equal(created.status, 201);
  const { id, uploadUrl } = created.body as { id: string; uploadUrl: string };
  assert.match(uploadUrl, /upload\/a\//);
  const before = (await as('a', 'GET', `/walks/${walk}/clips`)).body as { clips: unknown[] };
  assert.equal(before.clips.length, 0);
  assert.equal((await as('a', 'POST', `/clips/${id}/uploaded`)).status, 204);
  const after = (await as('a', 'GET', `/walks/${walk}/clips`)).body as {
    clips: { safetyTags: string[]; transcript: string; accuracyMeters: number; audioUrl: string }[];
  };
  assert.deepEqual(after.clips[0]?.safetyTags, ['crossing']);
  assert.equal(after.clips[0]?.accuracyMeters, 8);
  assert.match(after.clips[0]?.transcript ?? '', /^Passage/);
  assert.match(after.clips[0]?.audioUrl ?? '', /^https:\/\/storage.test\/read\//);
});

test('only the author adds clips, and bad clips are refused', async () => {
  const { as, walkOf } = await setup();
  const walk = await walkOf('a');
  assert.equal((await as('b', 'POST', `/walks/${walk}/clips`, clip)).status, 404);
  for (const bad of [
    { ...clip, durationMs: 2000 },
    { ...clip, durationMs: 31_000 },
    { ...clip, transcript: '   ' },
    { ...clip, kind: 'description' },
    { ...clip, safetyTags: ['lava'] },
  ]) {
    assert.equal((await as('a', 'POST', `/walks/${walk}/clips`, bad)).status, 422);
  }
});

test('deleting a clip or its walk removes the audio files', async () => {
  const { as, walkOf, removed } = await setup();
  const walk = await walkOf('a');
  const first = ((await as('a', 'POST', `/walks/${walk}/clips`, clip)).body as { id: string }).id;
  await as('a', 'POST', `/walks/${walk}/clips`, clip);
  assert.equal((await as('b', 'DELETE', `/clips/${first}`)).status, 404);
  assert.equal((await as('a', 'DELETE', `/clips/${first}`)).status, 204);
  assert.equal(removed.length, 1);
  assert.equal((await as('a', 'DELETE', `/walks/${walk}`)).status, 204);
  assert.equal(removed.length, 2);
});
