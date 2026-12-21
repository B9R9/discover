export function isNearby(
  coords: { latitude: number; longitude: number; accuracy: number | null },
  [lon, lat]: readonly [number, number],
  timestamp: number,
  now: number,
) {
  const age = now - timestamp;
  if (!(age >= 0 && age <= 15000)) return false;
  const accuracy = coords.accuracy;
  if (accuracy === null || !(accuracy >= 0 && accuracy <= 30)) return false;
  const north = (coords.latitude - lat) * 111320;
  const east = (coords.longitude - lon) * 111320 * Math.cos((lat * Math.PI) / 180);
  return Math.hypot(north, east) <= 40;
}
