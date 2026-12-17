// Spec balades-audio, rules 6 to 11: when a clip plays, when a safety clip is announced, when the app stops guessing.
// Starting values, to be tuned with blind walkers before they are fixed.
export const BASE_RADIUS_METERS = 20;
export const MAX_RADIUS_METERS = 40;
export const SAFETY_NOTICE_METERS = 40;
// Above this accuracy nothing plays on its own; back to automatic once it is under RESUME_ACCURACY_METERS.
export const MANUAL_ACCURACY_METERS = 40;
export const RESUME_ACCURACY_METERS = 25;

export type ClipKind = 'description' | 'safety';

export interface PlacedClip {
  id: string;
  kind: ClipKind;
  // Meters along the route.
  offset: number;
}

export interface Listener {
  // Meters along the route, and from it.
  offset: number;
  away: number;
  accuracy: number;
}

export type ClipEvent =
  | { kind: 'play'; clip: PlacedClip }
  | { kind: 'notice'; clip: PlacedClip; meters: number }
  | { kind: 'manual' }
  | null;

export function triggerRadius(accuracy: number): number {
  return Math.min(MAX_RADIUS_METERS, Math.max(BASE_RADIUS_METERS, accuracy));
}

// The one thing to say now, safety first. `played` and `noticed` hold the clips already heard or announced.
export function nextClipEvent(
  clips: readonly PlacedClip[],
  listener: Listener,
  played: ReadonlySet<string>,
  noticed: ReadonlySet<string>,
): ClipEvent {
  if (listener.accuracy > MANUAL_ACCURACY_METERS) return { kind: 'manual' };
  const radius = triggerRadius(listener.accuracy);
  if (listener.away > radius) return null;
  const ahead = (clip: PlacedClip) => clip.offset - listener.offset;
  const byPriority = [...clips].sort(
    (a, b) => Number(b.kind === 'safety') - Number(a.kind === 'safety') || ahead(a) - ahead(b),
  );
  for (const clip of byPriority) {
    const distance = ahead(clip);
    if (!played.has(clip.id) && Math.abs(distance) <= radius) return { kind: 'play', clip };
    // Rule 7: a safety clip is announced before reaching it, never only on arrival.
    if (
      clip.kind === 'safety' &&
      !noticed.has(clip.id) &&
      !played.has(clip.id) &&
      distance > radius &&
      distance <= SAFETY_NOTICE_METERS + radius
    ) {
      return { kind: 'notice', clip, meters: Math.round(distance / 10) * 10 };
    }
  }
  return null;
}
