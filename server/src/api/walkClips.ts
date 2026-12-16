import type { WalkClip } from '@discover/shared';

import { parseNewClip } from './clipInput.ts';
import type { Reply, Request, Services } from './routes.ts';
import { authenticate } from './session.ts';

const UUID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';
const WALK_CLIPS = new RegExp(`^/walks/(${UUID})/clips$`);
const CLIP = new RegExp(`^/clips/(${UUID})(/uploaded|/report)?$`);
const READ_URL_SECONDS = 3600;

const error = (status: number, code: string): Reply => ({ status, body: { error: code } });
const NO_CONTENT: Reply = { status: 204, body: null };

async function listClips(user: string | null, walkId: string, services: Services): Promise<Reply> {
  const { walks, clips, audioStorage } = services;
  if (!clips || !audioStorage) return error(503, 'storage_unavailable');
  // Same visibility as the walk: Détour's for everyone, the others for their author and friends.
  if (!(await walks.list(user)).some((walk) => walk.id === walkId))
    return error(404, 'unknown_walk');
  const rows = await clips.list(user, walkId);
  const urls = await audioStorage.createReadUrls(
    rows.map((row) => row.path),
    READ_URL_SECONDS,
  );
  const list: WalkClip[] = [];
  rows.forEach(({ path: _path, ...row }, index) => {
    const audioUrl = urls[index];
    if (audioUrl) list.push({ ...row, audioUrl });
  });
  return { status: 200, body: { clips: list } };
}

// Answers the audio clip routes; null when the path is not one of them.
export async function walkClipsRoute(request: Request, services: Services): Promise<Reply | null> {
  const { method, pathname, authorization, body } = request;
  const walk = WALK_CLIPS.exec(pathname);
  const clip = CLIP.exec(pathname);
  if (!walk && !clip) return null;
  const { auth, clips, audioStorage } = services;

  if (walk && method === 'GET' && !authorization) return listClips(null, walk[1]!, services);
  const user = await authenticate(authorization, auth);
  if (typeof user !== 'string') return user;
  if (!clips || !audioStorage) return error(503, 'storage_unavailable');

  if (walk) {
    if (method === 'GET') return listClips(user, walk[1]!, services);
    if (method !== 'POST') return error(405, 'method_not_allowed');
    const input = parseNewClip(body);
    if (!input) return error(422, 'invalid_clip');
    const created = await clips.create(user, walk[1]!, input);
    if (created === 'not_yours') return error(404, 'unknown_walk');
    if (created === 'full') return error(409, 'too_many_clips');
    return {
      status: 201,
      body: { id: created.id, uploadUrl: await audioStorage.createUploadUrl(created.path) },
    };
  }

  const id = clip?.[1] ?? '';
  const action = clip?.[2];
  if (!action && method === 'DELETE') {
    const path = await clips.remove(user, id);
    if (path === null) return error(404, 'unknown_clip');
    await audioStorage.remove([path]);
    return NO_CONTENT;
  }
  if (action === '/uploaded' && method === 'POST') {
    return (await clips.confirmUpload(user, id)) ? NO_CONTENT : error(404, 'unknown_clip');
  }
  if (action === '/report' && method === 'POST') {
    const outcome = await clips.report(user, id);
    return outcome === 'ok'
      ? NO_CONTENT
      : outcome === 'own'
        ? error(422, 'own_clip')
        : error(404, 'unknown_clip');
  }
  return error(405, 'method_not_allowed');
}
