import { CLIP_KINDS, SAFETY_TAGS, type WalkClip } from '@discover/shared';
import { File } from 'expo-file-system';

import { call, toResult, type SocialResult } from '@/features/social/apiClient';
import type { TranslationKey } from '@/lib/i18n/t';

const UPLOAD_FAILED: TranslationKey = 'circle.error.upload';

export type NewClipInput = Omit<WalkClip, 'id' | 'audioUrl' | 'mine'>;

const isPoint = (p: unknown) =>
  Array.isArray(p) && p.length === 2 && p.every((n) => typeof n === 'number');

function isClip(value: unknown): value is WalkClip {
  if (typeof value !== 'object' || value === null) return false;
  const c = value as Record<string, unknown>;
  return (
    typeof c.id === 'string' &&
    CLIP_KINDS.some((kind) => kind === c.kind) &&
    Array.isArray(c.safetyTags) &&
    c.safetyTags.every((tag) => SAFETY_TAGS.some((known) => known === tag)) &&
    isPoint(c.position) &&
    typeof c.accuracyMeters === 'number' &&
    typeof c.durationMs === 'number' &&
    typeof c.transcript === 'string' &&
    typeof c.audioUrl === 'string' &&
    typeof c.mine === 'boolean'
  );
}

export function parseClips(body: unknown): WalkClip[] | null {
  const clips =
    typeof body === 'object' && body !== null ? (body as { clips?: unknown }).clips : null;
  return Array.isArray(clips) && clips.every(isClip) ? clips : null;
}

function parseCreated(body: unknown): { id: string; uploadUrl: string } | null {
  if (typeof body !== 'object' || body === null) return null;
  const { id, uploadUrl } = body as Record<string, unknown>;
  return typeof id === 'string' && typeof uploadUrl === 'string' ? { id, uploadUrl } : null;
}

export async function fetchClips(walkId: string): Promise<SocialResult<WalkClip[]>> {
  return toResult(await call(`/walks/${walkId}/clips`, 'GET', undefined, true), parseClips);
}

async function upload(uploadUrl: string, fileUri: string): Promise<boolean> {
  try {
    const bytes = new Uint8Array(await new File(fileUri).arrayBuffer());
    const response = await fetch(uploadUrl, {
      method: 'PUT',
      headers: { 'content-type': 'audio/mp4' },
      body: bytes.buffer as ArrayBuffer,
    });
    return response.ok;
  } catch {
    return false;
  }
}

// Same as a photo: the clip row first, then the file, then the clip becomes visible. A failed upload leaves nothing.
export async function publishClip(
  walkId: string,
  clip: NewClipInput,
  fileUri: string,
): Promise<SocialResult<true>> {
  const created = toResult(await call(`/walks/${walkId}/clips`, 'POST', clip), parseCreated);
  if (!created.ok) return created;
  const { id, uploadUrl } = created.value;
  if (!(await upload(uploadUrl, fileUri))) {
    await call(`/clips/${id}`, 'DELETE');
    return { ok: false, error: UPLOAD_FAILED };
  }
  return toResult(await call(`/clips/${id}/uploaded`, 'POST'), (): true => true);
}

export async function deleteClip(id: string): Promise<SocialResult<true>> {
  return toResult(await call(`/clips/${id}`, 'DELETE'), (): true => true);
}
