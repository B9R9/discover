import {
  CLIP_KINDS,
  MAX_CLIP_MS,
  MAX_CLIP_TEXT,
  MIN_CLIP_MS,
  SAFETY_TAGS,
  type ClipKind,
  type SafetyTag,
} from '@discover/shared';

import type { NewClip } from './walkClipsStore.ts';

const isKind = (value: unknown): value is ClipKind => CLIP_KINDS.some((kind) => kind === value);
const isTag = (value: unknown): value is SafetyTag => SAFETY_TAGS.some((tag) => tag === value);

// What the app sends before uploading a clip's file. Null when any field is missing or out of range.
export function parseNewClip(body: unknown): NewClip | null {
  if (typeof body !== 'object' || body === null) return null;
  const { position, accuracyMeters, kind, safetyTags, durationMs, transcript } = body as Record<
    string,
    unknown
  >;
  const [lon, lat] = (
    Array.isArray(position) && position.length === 2 ? position : []
  ) as unknown[];
  if (typeof lon !== 'number' || typeof lat !== 'number') return null;
  if (!Number.isFinite(lon) || !Number.isFinite(lat) || Math.abs(lon) > 180 || Math.abs(lat) > 90) {
    return null;
  }
  if (typeof accuracyMeters !== 'number' || !(accuracyMeters >= 0 && accuracyMeters <= 1000))
    return null;
  if (typeof durationMs !== 'number' || !(durationMs >= MIN_CLIP_MS && durationMs <= MAX_CLIP_MS)) {
    return null;
  }
  if (!isKind(kind) || !Array.isArray(safetyTags) || !safetyTags.every(isTag)) return null;
  // Only a safety clip says what the danger is.
  if (kind === 'description' && safetyTags.length > 0) return null;
  if (typeof transcript !== 'string') return null;
  const text = transcript.trim();
  if (!text || text.length > MAX_CLIP_TEXT) return null;
  return {
    position: [lon, lat],
    accuracyMeters: Math.round(accuracyMeters),
    kind,
    safetyTags: [...new Set(safetyTags)],
    durationMs: Math.round(durationMs),
    transcript: text,
  };
}
