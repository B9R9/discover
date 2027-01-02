import { supabase } from '@/features/account/supabase';
import { fetchWithTimeout } from '@/lib/fetchWithTimeout';
import type { TranslationKey } from '@/lib/i18n/t';

export type SocialResult<T> = { ok: true; value: T } | { ok: false; error: TranslationKey };

export interface Answer {
  status: number;
  body: unknown;
}

const ERRORS: Record<string, TranslationKey> = {
  pseudo_taken: 'circle.error.taken',
  invalid_pseudo: 'circle.error.invalidPseudo',
  unknown_pseudo: 'circle.error.unknown',
  self: 'circle.error.self',
  already_requested: 'circle.error.exists',
  profile_required: 'circle.error.profileRequired',
  invalid_post: 'circle.error.invalidPost',
  unknown_post: 'circle.error.unknownPost',
  own_post: 'circle.error.ownPost',
  already_proposed: 'spot.error.exists',
  too_many_pending: 'spot.error.tooMany',
  invalid_spot: 'spot.error.invalid',
  invalid_walk: 'walk.error.invalid',
  unknown_walk: 'walk.error.unknown',
  own_walk: 'walk.error.own',
  invalid_clip: 'audioWalk.error.invalid',
  too_many_clips: 'audioWalk.error.full',
  unknown_clip: 'audioWalk.error.unknown',
  not_friends: 'circle.error.notFriends',
  too_many_shares: 'circle.error.tooManyShares',
  invalid_share: 'circle.error.invalidShare',
  unknown_share: 'circle.error.unknownShare',
  unknown_event: 'outings.error.unknown',
  invalid_comment: 'comments.error.invalid',
  unknown_comment: 'comments.error.unknown',
  rate_limited: 'circle.error.rateLimited',
};

const NETWORK: TranslationKey = 'account.error.network';

function errorCode(body: unknown): string | undefined {
  if (typeof body !== 'object' || body === null || !('error' in body)) return undefined;
  return typeof body.error === 'string' ? body.error : undefined;
}

function parse(text: string): unknown {
  try {
    return text ? JSON.parse(text) : null;
  } catch {
    return null;
  }
}

// Only a pseudo and a session token leave the phone: no position, no game data.
// `anonymous` lets a visitor without a session read what is open to everyone (the walks made by Détour).
export async function call(
  path: string,
  method: string,
  body?: unknown,
  anonymous = false,
  timeoutMs?: number,
): Promise<Answer | null> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  const baseUrl = process.env.EXPO_PUBLIC_API_URL;
  if ((!token && !anonymous) || !baseUrl) return null;
  try {
    const response = await fetchWithTimeout(
      `${baseUrl}${path}`,
      {
        method,
        headers: {
          ...(token ? { authorization: `Bearer ${token}` } : {}),
          ...(body === undefined ? {} : { 'content-type': 'application/json' }),
        },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      },
      fetch,
      timeoutMs,
    );
    return { status: response.status, body: parse(response.text) };
  } catch {
    return null;
  }
}

export function toResult<T>(
  answer: Answer | null,
  value: (body: unknown) => T | null,
): SocialResult<T> {
  if (!answer) return { ok: false, error: NETWORK };
  if (answer.status >= 200 && answer.status < 300) {
    const parsed = value(answer.body);
    return parsed === null ? { ok: false, error: NETWORK } : { ok: true, value: parsed };
  }
  const code = errorCode(answer.body);
  return { ok: false, error: (code && ERRORS[code]) || NETWORK };
}
