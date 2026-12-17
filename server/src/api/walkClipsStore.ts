import {
  HIDE_AFTER_REPORTS,
  MAX_CLIPS_PER_WALK,
  type ClipKind,
  type SafetyTag,
} from '@discover/shared';

import type { Sql } from '../db.ts';

export interface NewClip {
  position: [number, number];
  accuracyMeters: number;
  kind: ClipKind;
  safetyTags: SafetyTag[];
  durationMs: number;
  transcript: string;
}

export interface ClipRow extends NewClip {
  id: string;
  path: string;
  mine: boolean;
}

export interface WalkClipsStore {
  // Only the walk's author adds clips: 'not_yours' otherwise, 'full' past MAX_CLIPS_PER_WALK.
  create(
    userId: string,
    walkId: string,
    clip: NewClip,
  ): Promise<{ id: string; path: string } | 'not_yours' | 'full'>;
  confirmUpload(userId: string, clipId: string): Promise<boolean>;
  // Uploaded, not hidden. The caller checks first that the user may see the walk.
  list(userId: string | null, walkId: string): Promise<ClipRow[]>;
  // The file path to remove from Storage, or null when the clip is not this user's.
  remove(userId: string, clipId: string): Promise<string | null>;
  report(userId: string, clipId: string): Promise<'ok' | 'unknown' | 'own'>;
  // Every file of a walk, or of a user: removed before the rows go.
  pathsOfWalk(walkId: string): Promise<string[]>;
  pathsOfUser(userId: string): Promise<string[]>;
}

export function postgresWalkClipsStore(sql: Sql): WalkClipsStore {
  return {
    async create(userId, walkId, clip) {
      const [walk] = await sql<{ author: string | null; clips: number }[]>`
        select author, (select count(*)::int from walk_audio_clips where walk_id = ${walkId}) as clips
        from walks where id = ${walkId}`;
      if (!walk || walk.author !== userId) return 'not_yours';
      if (walk.clips >= MAX_CLIPS_PER_WALK) return 'full';
      const [longitude, latitude] = clip.position;
      const [row] = await sql<{ id: string }[]>`
        insert into walk_audio_clips
          (walk_id, author, longitude, latitude, accuracy_m, kind, safety_tags, duration_ms, transcript, path)
        values (${walkId}, ${userId}, ${longitude}, ${latitude}, ${clip.accuracyMeters}, ${clip.kind},
          ${clip.safetyTags}, ${clip.durationMs}, ${clip.transcript}, '')
        returning id`;
      if (!row) return 'not_yours';
      const path = `${userId}/${walkId}/${row.id}.m4a`;
      await sql`update walk_audio_clips set path = ${path} where id = ${row.id}`;
      return { id: row.id, path };
    },

    async confirmUpload(userId, clipId) {
      const rows = await sql`
        update walk_audio_clips set uploaded = true where id = ${clipId} and author = ${userId} returning 1`;
      return rows.length > 0;
    },

    async list(userId, walkId) {
      const rows = await sql<
        (Omit<ClipRow, 'position'> & { longitude: number; latitude: number })[]
      >`
        select id, longitude, latitude, accuracy_m as "accuracyMeters", kind, safety_tags as "safetyTags",
          duration_ms as "durationMs", transcript, path, coalesce(author = ${userId}, false) as mine
        from walk_audio_clips
        where walk_id = ${walkId} and uploaded and not hidden
        order by created_at`;
      return rows.map(({ longitude, latitude, ...row }) => ({
        ...row,
        position: [longitude, latitude],
      }));
    },

    async remove(userId, clipId) {
      const [row] = await sql<{ path: string }[]>`
        delete from walk_audio_clips where id = ${clipId} and author = ${userId} returning path`;
      return row?.path ?? null;
    },

    async report(userId, clipId) {
      const [clip] = await sql<
        { author: string }[]
      >`select author from walk_audio_clips where id = ${clipId}`;
      if (!clip) return 'unknown';
      if (clip.author === userId) return 'own';
      await sql`insert into walk_audio_reports (clip_id, reporter) values (${clipId}, ${userId}) on conflict do nothing`;
      await sql`
        update walk_audio_clips set hidden = true
        where id = ${clipId}
          and (select count(*) from walk_audio_reports where clip_id = ${clipId}) >= ${HIDE_AFTER_REPORTS}`;
      return 'ok';
    },

    async pathsOfWalk(walkId) {
      const rows = await sql<
        { path: string }[]
      >`select path from walk_audio_clips where walk_id = ${walkId}`;
      return rows.map((row) => row.path);
    },

    async pathsOfUser(userId) {
      const rows = await sql<
        { path: string }[]
      >`select path from walk_audio_clips where author = ${userId}`;
      return rows.map((row) => row.path);
    },
  };
}
