import type { IceStatusResponse, IceTrackState, IceTrackStatus } from '@discover/shared';

// City of Helsinki open outdoor sports API (Ulkoliikunta / Lipas): official maintained winter tracks.
const API =
  'https://api.hel.fi/servicemap/v2/unit/?service=429&observation_type=condition&page_size=50';
const USER_AGENT = 'Detour/0.1 (+https://github.com/B9R9/discover)';
const OPEN_STATES = new Set(['good', 'satisfactory', 'open', 'usable']);
const CLOSED_STATES = new Set(['closed', 'unusable', 'poor', 'maintenance', 'no_snow']);
const ICE_TRACK_PATTERN = /jää|ice|luistelu|retkiluist|saari|laajalahti|munkkiniemi|vuosaari/i;

type Json = Record<string, unknown>;
const isRecord = (v: unknown): v is Json => typeof v === 'object' && v !== null;

function mapConditionToState(condition: string): IceTrackState {
  const lower = condition.toLowerCase();
  if (OPEN_STATES.has(lower)) return 'open';
  if (CLOSED_STATES.has(lower)) return 'closed';
  return 'unknown';
}

export function parseHelsinkiIceTracks(body: unknown): IceTrackStatus[] {
  if (!isRecord(body) || !Array.isArray(body.results)) return [];
  const out: IceTrackStatus[] = [];
  for (const item of body.results) {
    if (!isRecord(item)) continue;
    const names = isRecord(item.name) ? item.name : null;
    const name =
      (typeof names?.fi === 'string' && names.fi) ||
      (typeof names?.en === 'string' && names.en) ||
      '';
    if (!name || !ICE_TRACK_PATTERN.test(name)) continue;
    const observations = Array.isArray(item.observations) ? item.observations : [];
    const latest = observations.find((o) => isRecord(o) && o.property === 'condition') as
      Json | undefined;
    const value = isRecord(latest?.value) ? latest.value : null;
    const condition =
      (typeof value?.en === 'string' && value.en) ||
      (typeof value?.fi === 'string' && value.fi) ||
      (typeof latest?.value === 'string' && latest.value) ||
      'unknown';
    const id = typeof item.id === 'number' || typeof item.id === 'string' ? String(item.id) : name;
    out.push({
      id: `hel-ice-${id}`,
      name,
      status: mapConditionToState(condition),
      condition,
      url: `https://ulkoliikunta.fi/en/`,
    });
  }
  return out;
}

export async function fetchHelsinkiIceStatus(
  now: Date = new Date(),
  fetchFn: typeof fetch = fetch,
): Promise<IceStatusResponse> {
  try {
    const response = await fetchFn(API, {
      headers: { 'user-agent': USER_AGENT },
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) {
      return { cityId: 'helsinki', checkedAt: now.toISOString(), tracks: [] };
    }
    const body: unknown = await response.json();
    return {
      cityId: 'helsinki',
      checkedAt: now.toISOString(),
      tracks: parseHelsinkiIceTracks(body),
    };
  } catch {
    return { cityId: 'helsinki', checkedAt: now.toISOString(), tracks: [] };
  }
}
