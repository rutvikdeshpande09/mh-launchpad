import "server-only";

/**
 * Rough centre of each community, used only by the visitor's own browser to sort "near me".
 * Uses the free Open-Meteo geocoding service (no key, no personal data: only the town name is sent).
 * Results are cached per server instance, and a failure just hides the "near me" button.
 */
export interface Point { lat: number; lng: number }

const cache = new Map<string, Point | null>();

async function lookup(name: string): Promise<Point | null> {
  const key = name.toLowerCase();
  if (cache.has(key)) return cache.get(key) ?? null;
  try {
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=1&language=en&format=json`;
    const res = await fetch(url, { signal: AbortSignal.timeout(2500), next: { revalidate: 60 * 60 * 24 * 30 } });
    const data = (await res.json()) as { results?: { latitude: number; longitude: number }[] };
    const r = data.results?.[0];
    const point = r ? { lat: r.latitude, lng: r.longitude } : null;
    cache.set(key, point);
    return point;
  } catch {
    return null; // not cached, so a later request can try again
  }
}

export async function geocodeCommunities(names: string[]): Promise<Record<string, Point>> {
  const unique = [...new Set(names.filter((n) => n && n !== "Other"))].slice(0, 30);
  const found = await Promise.all(unique.map(async (n) => [n, await lookup(n)] as const));
  return Object.fromEntries(found.filter((e): e is [string, Point] => e[1] !== null));
}
