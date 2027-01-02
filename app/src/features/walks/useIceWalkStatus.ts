import type { IceStatusResponse, IceTrackStatus } from '@discover/shared';
import { useEffect, useState } from 'react';

import type { CityId } from '@/features/city/cities';
import { fetchWithTimeout } from '@/lib/fetchWithTimeout';

// Fail-closed safety policy: official ice status older than 18 hours is treated as unknown/unsafe.
export const ICE_STATUS_MAX_AGE_MS = 18 * 3_600_000;

export function isIceTrackUsable(
  track: IceTrackStatus,
  checkedAt: string,
  now: Date = new Date(),
): boolean {
  if (track.status !== 'open') return false;
  const checkedMs = Date.parse(checkedAt);
  if (Number.isNaN(checkedMs)) return false;
  const ageMs = now.getTime() - checkedMs;
  return ageMs >= 0 && ageMs <= ICE_STATUS_MAX_AGE_MS;
}

export function openIceTracks(
  response: IceStatusResponse | null,
  now: Date = new Date(),
): IceTrackStatus[] {
  if (!response) return [];
  return response.tracks.filter((track) => isIceTrackUsable(track, response.checkedAt, now));
}

export function useIceWalkStatus(city: CityId): IceTrackStatus[] {
  const [tracks, setTracks] = useState<IceTrackStatus[]>([]);

  useEffect(() => {
    if (city !== 'helsinki') {
      return;
    }
    const baseUrl = process.env.EXPO_PUBLIC_API_URL;
    if (!baseUrl) return;
    let active = true;
    fetchWithTimeout(`${baseUrl}/cities/helsinki/ice-status`, { method: 'GET' })
      .then((res) => {
        if (!active || !res.ok) return;
        const parsed = JSON.parse(res.text) as IceStatusResponse;
        if (parsed && parsed.cityId === 'helsinki' && Array.isArray(parsed.tracks)) {
          setTracks(openIceTracks(parsed));
        }
      })
      .catch(() => {
        if (active) setTracks([]);
      });
    return () => {
      active = false;
    };
  }, [city]);

  return city === 'helsinki' ? tracks : [];
}
