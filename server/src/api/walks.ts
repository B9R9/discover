import type { Reply, Request, Services } from './routes.ts';
import { authenticate } from './session.ts';
import { parseNewWalk } from './walkInput.ts';

const UUID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';
const WALK = new RegExp(`^/walks/(${UUID})(/report)?$`);

const error = (status: number, code: string): Reply => ({ status, body: { error: code } });
const NO_CONTENT: Reply = { status: 204, body: null };

// Answers the walk routes; null when the path is not one of them.
export async function walksRoute(
  { method, pathname, authorization, body }: Request,
  { auth, walks, clips, audioStorage }: Services,
): Promise<Reply | null> {
  const walk = WALK.exec(pathname);
  if (pathname !== '/walks' && !walk) return null;

  // Walks made by Détour are open to everyone: a plain GET without a session lists only those.
  if (pathname === '/walks' && method === 'GET' && !authorization) {
    return { status: 200, body: { walks: await walks.list(null) } };
  }

  const user = await authenticate(authorization, auth);
  if (typeof user !== 'string') return user;

  if (pathname === '/walks') {
    if (method === 'GET') return { status: 200, body: { walks: await walks.list(user) } };
    if (method !== 'POST') return error(405, 'method_not_allowed');
    const input = parseNewWalk(body);
    if (!input) return error(422, 'invalid_walk');
    const id = await walks.create(user, input);
    return id ? { status: 201, body: { id } } : error(409, 'profile_required');
  }

  const id = walk?.[1] ?? '';
  if (walk?.[2]) {
    if (method !== 'POST') return error(405, 'method_not_allowed');
    const outcome = await walks.report(user, id);
    return outcome === 'ok'
      ? NO_CONTENT
      : outcome === 'own'
        ? error(422, 'own_walk')
        : error(404, 'unknown_walk');
  }
  if (method !== 'DELETE') return error(405, 'method_not_allowed');
  // Read before the rows go with the walk: the audio files would be left behind otherwise.
  const audio = (await clips?.pathsOfWalk(id)) ?? [];
  if (!(await walks.remove(user, id))) return error(404, 'unknown_walk');
  await audioStorage?.remove(audio);
  return NO_CONTENT;
}
