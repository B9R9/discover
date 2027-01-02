import type { NativeSponsor, SponsorsResponse } from '@discover/shared';

const CITY_SPONSORS = /^\/cities\/([a-z0-9-]+)\/sponsors$/;

// Editorial local sponsors keyed by cityId. Zero GPS or personal data is ever read or stored.
const DEFAULT_SPONSORS: Record<string, readonly NativeSponsor[]> = {
  helsinki: [
    {
      id: 'hel-local-design',
      cityId: 'helsinki',
      title: 'Design District Helsinki',
      subtitle: 'Ateliers, boutiques indépendantes et galeries au cœur de Punavuori.',
      ctaLabel: 'Découvrir',
      url: 'https://www.designdistrict.fi/',
      badge: 'Sponsorisé',
    },
  ],
  paris: [
    {
      id: 'par-local-culture',
      cityId: 'paris',
      title: 'Librairies indépendantes de Paris',
      subtitle: 'Une sélection d’adresses de quartier pour flâner entre deux balades.',
      ctaLabel: 'Découvrir',
      url: 'https://www.parislibrairies.fr/',
      badge: 'Sponsorisé',
    },
  ],
};

export interface SponsorsProvider {
  listForCity(cityId: string): Promise<readonly NativeSponsor[]>;
}

export function createStaticSponsorsProvider(
  catalog: Record<string, readonly NativeSponsor[]> = DEFAULT_SPONSORS,
): SponsorsProvider {
  return {
    async listForCity(cityId) {
      return catalog[cityId] ?? [];
    },
  };
}

export async function sponsorsRoute(
  method: string,
  pathname: string,
  provider: SponsorsProvider = createStaticSponsorsProvider(),
): Promise<{ status: number; body: SponsorsResponse | { error: string } } | null> {
  const match = CITY_SPONSORS.exec(pathname);
  if (!match) return null;
  if (method !== 'GET') return { status: 405, body: { error: 'method_not_allowed' } };
  const cityId = match[1]!;
  const sponsors = await provider.listForCity(cityId);
  return { status: 200, body: { cityId, sponsors: [...sponsors] } };
}
