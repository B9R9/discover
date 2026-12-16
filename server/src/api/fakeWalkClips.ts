import { MAX_CLIPS_PER_WALK } from '@discover/shared';

import type { ClipRow, WalkClipsStore } from './walkClipsStore.ts';

interface FakeClip extends Omit<ClipRow, 'mine'> {
  walkId: string;
  author: string;
  uploaded: boolean;
}

// In-memory clips. `authorOf` says who wrote each walk.
export function fakeWalkClips(authorOf: (walkId: string) => string | null): WalkClipsStore {
  const clips = new Map<string, FakeClip>();
  let next = 0;
  return {
    create: (user, walkId, clip) => {
      if (authorOf(walkId) !== user) return Promise.resolve('not_yours');
      if ([...clips.values()].filter((c) => c.walkId === walkId).length >= MAX_CLIPS_PER_WALK) {
        return Promise.resolve('full');
      }
      const id = `00000000-0000-4000-8000-${String(++next).padStart(12, '0')}`;
      const path = `${user}/${walkId}/${id}.m4a`;
      clips.set(id, { ...clip, id, path, walkId, author: user, uploaded: false });
      return Promise.resolve({ id, path });
    },
    confirmUpload: (user, id) => {
      const clip = clips.get(id);
      if (clip?.author !== user) return Promise.resolve(false);
      clip.uploaded = true;
      return Promise.resolve(true);
    },
    list: (user, walkId) =>
      Promise.resolve(
        [...clips.values()]
          .filter((c) => c.walkId === walkId && c.uploaded)
          .map(({ walkId: _w, author, uploaded: _u, ...row }) => ({
            ...row,
            mine: author === user,
          })),
      ),
    remove: (user, id) => {
      const clip = clips.get(id);
      if (clip?.author !== user) return Promise.resolve(null);
      clips.delete(id);
      return Promise.resolve(clip.path);
    },
    report: (user, id) => {
      const clip = clips.get(id);
      if (!clip) return Promise.resolve('unknown');
      return Promise.resolve(clip.author === user ? 'own' : 'ok');
    },
    pathsOfWalk: (walkId) =>
      Promise.resolve([...clips.values()].filter((c) => c.walkId === walkId).map((c) => c.path)),
    pathsOfUser: (user) =>
      Promise.resolve([...clips.values()].filter((c) => c.author === user).map((c) => c.path)),
  };
}
