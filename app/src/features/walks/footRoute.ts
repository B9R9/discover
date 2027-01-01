import { snapWalk, type Stop } from './snapWalk';

// The FOSSGIS server knows footpaths, unlike the OSRM demo server, which routes for cars whatever the URL says.
// "routed-foot" is what picks the walking profile; OSRM ignores the last word, and this is the form its other clients use.
const FOSSGIS_URL = 'https://routing.openstreetmap.de/routed-foot/route/v1/driving';
// Its rules: one request per second at most, and an app that says who it is.
const FOSSGIS_INTERVAL_MS = 1100;

let queue: Promise<unknown> = Promise.resolve();

function isStop(value: unknown): value is Stop {
  return Array.isArray(value) && value.length >= 2 && value.every((n) => typeof n === 'number');
}

export function parseOsrm(body: unknown): Stop[] | null {
  const routes = (body as { routes?: unknown } | null)?.routes;
  const first = Array.isArray(routes) ? (routes[0] as unknown) : null;
  const line = (first as { geometry?: { coordinates?: unknown } } | null)?.geometry?.coordinates;
  return Array.isArray(line) && line.length > 1 && line.every(isStop) ? line : null;
}

async function askFossgis(stops: readonly Stop[]): Promise<Stop[] | null> {
  const points = stops.map((stop) => stop.join(',')).join(';');
  try {
    const response = await fetch(`${FOSSGIS_URL}/${points}?geometries=geojson&overview=full`, {
      headers: { 'User-Agent': 'Detour-app' },
    });
    return response.ok ? parseOsrm(await response.json()) : null;
  } catch {
    return null;
  }
}

function fossgisRoute(stops: readonly Stop[]): Promise<Stop[] | null> {
  const answer = queue.then(() => askFossgis(stops));
  queue = answer.then(() => new Promise((resolve) => setTimeout(resolve, FOSSGIS_INTERVAL_MS)));
  return answer;
}

// OpenRouteService when the app has its key, the FOSSGIS server otherwise. Null: no route, never a car route.
export async function fetchFootRoute(
  stops: readonly Stop[],
  apiKey = process.env.EXPO_PUBLIC_ORS_KEY,
): Promise<Stop[] | null> {
  if (stops.length < 2) return null;
  const snapped = await snapWalk(stops, apiKey);
  return snapped.kind === 'walk' ? snapped.walk.path : fossgisRoute(stops);
}
