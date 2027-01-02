import type { NativeSponsor, SponsorsResponse } from '@discover/shared';
import { useEffect, useState } from 'react';

import { fetchWithTimeout } from '@/lib/fetchWithTimeout';

const API_URL = process.env.EXPO_PUBLIC_API_URL;

// Fetches at most 1 editorial local sponsor card for the active city.
// Sends only cityId in the URL path — never sends GPS, device ID, or user ID.
export function useCitySponsor(cityId: string, enabled: boolean): NativeSponsor | null {
  const [sponsor, setSponsor] = useState<NativeSponsor | null>(null);

  useEffect(() => {
    if (!enabled || !API_URL) return;
    let cancelled = false;
    fetchWithTimeout(`${API_URL}/cities/${encodeURIComponent(cityId)}/sponsors`, {}, fetch, 15_000)
      .then((res) => (res.ok ? (JSON.parse(res.text) as SponsorsResponse) : null))
      .then((data) => {
        if (!cancelled) setSponsor(data?.sponsors[0] ?? null);
      })
      .catch(() => {
        if (!cancelled) setSponsor(null);
      });
    return () => {
      cancelled = true;
    };
  }, [cityId, enabled]);

  return enabled ? sponsor : null;
}
