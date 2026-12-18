// Finished recap data per player / group, source and year, kept in localStorage: a reload, "New recap" for the same
// name or switching back skips the parse and build. Only whole answers are kept (a recap with a call that failed is
// asked again next time). A past year's recap is kept 7 days (it cannot change), this year's 30 min. Dates are stored
// as ISO strings and come back as Dates. The tracker answers under it are kept per URL as well (sources/httpCache.ts).
import { PAST_TTL_MS } from './sources/httpCache';

const PREFIX = 'recap.cache.';
export const CACHE_TTL_MS = 30 * 60 * 1000;
const ISO = /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?Z$/;

interface Entry {
  at: number;
  /** Missing in entries written before it existed: CACHE_TTL_MS. */
  ttl?: number;
  value: unknown;
}

/** How long a recap of `year` is kept. */
export function recapTtl(year: number, now = Date.now()): number {
  return year < new Date(now).getUTCFullYear() ? PAST_TTL_MS : CACHE_TTL_MS;
}

function store(): Storage | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

export function cacheKey(...parts: (string | number)[]): string {
  return PREFIX + parts.map((p) => String(p).toLowerCase()).join(':');
}

const live = (e: Entry, now: number) => now - e.at < (e.ttl ?? CACHE_TTL_MS);

export function readCache<T>(key: string, now = Date.now()): T | null {
  const s = store();
  const raw = s?.getItem(key);
  if (!raw) return null;
  try {
    const e = JSON.parse(raw, (_k, v) => (typeof v === 'string' && ISO.test(v) ? new Date(v) : v)) as Entry;
    if (live(e, now)) return e.value as T;
  } catch {
    /* unreadable: dropped below */
  }
  s?.removeItem(key);
  return null;
}

/** Drops this page's expired entries; returns the rest's keys, oldest first. */
function prune(s: Storage, now: number): string[] {
  const kept: [string, number][] = [];
  for (let i = s.length - 1; i >= 0; i--) {
    const k = s.key(i);
    if (!k?.startsWith(PREFIX)) continue;
    try {
      const e = JSON.parse(s.getItem(k) ?? '') as Entry;
      if (live(e, now)) kept.push([k, e.at]);
      else s.removeItem(k);
    } catch {
      s.removeItem(k);
    }
  }
  return kept.sort((a, b) => a[1] - b[1]).map(([k]) => k);
}

export function writeCache(key: string, value: unknown, now = Date.now(), ttl = CACHE_TTL_MS): void {
  const s = store();
  if (!s) return;
  const raw = JSON.stringify({ at: now, ttl, value } satisfies Entry);
  const oldest = prune(s, now).filter((k) => k !== key);
  for (;;) {
    try {
      s.setItem(key, raw);
      return;
    } catch {
      // Full: drop the oldest entry and try again; with none left it is not kept.
      const k = oldest.shift();
      if (!k) return;
      s.removeItem(k);
    }
  }
}

/** The cached value, else `load()`'s, kept for `ttl` when it says the answer was whole. */
export async function cached<T>(key: string, load: () => Promise<{ value: T; whole: boolean }>, ttl = CACHE_TTL_MS): Promise<T> {
  const hit = readCache<T>(key);
  if (hit !== null) return hit;
  const { value, whole } = await load();
  if (whole) writeCache(key, value, Date.now(), ttl);
  return value;
}
