// Finished recap data per player / group, source and year, kept in localStorage for a short while: a reload, "New
// recap" for the same name or switching back asks the tracker nothing. Only whole answers are kept (a recap with a
// call that failed is asked again next time). Dates are stored as ISO strings and come back as Dates.

const PREFIX = 'recap.cache.';
export const CACHE_TTL_MS = 30 * 60 * 1000;
const ISO = /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?Z$/;

interface Entry {
  at: number;
  value: unknown;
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

export function readCache<T>(key: string, now = Date.now()): T | null {
  const s = store();
  const raw = s?.getItem(key);
  if (!raw) return null;
  try {
    const e = JSON.parse(raw, (_k, v) => (typeof v === 'string' && ISO.test(v) ? new Date(v) : v)) as Entry;
    if (now - e.at < CACHE_TTL_MS) return e.value as T;
  } catch {
    /* unreadable: dropped below */
  }
  s?.removeItem(key);
  return null;
}

/** Drops this page's expired entries (all of them with `all`). */
function prune(s: Storage, now: number, all = false): void {
  for (let i = s.length - 1; i >= 0; i--) {
    const k = s.key(i);
    if (!k?.startsWith(PREFIX)) continue;
    if (all) {
      s.removeItem(k);
      continue;
    }
    try {
      if (now - (JSON.parse(s.getItem(k) ?? '') as Entry).at >= CACHE_TTL_MS) s.removeItem(k);
    } catch {
      s.removeItem(k);
    }
  }
}

export function writeCache(key: string, value: unknown, now = Date.now()): void {
  const s = store();
  if (!s) return;
  const raw = JSON.stringify({ at: now, value } satisfies Entry);
  prune(s, now);
  try {
    s.setItem(key, raw);
  } catch {
    // Full: start over with only this one.
    prune(s, now, true);
    try {
      s.setItem(key, raw);
    } catch {
      /* no room at all: not kept */
    }
  }
}

/** The cached value, else `load()`'s, kept when it says the answer was whole. */
export async function cached<T>(key: string, load: () => Promise<{ value: T; whole: boolean }>): Promise<T> {
  const hit = readCache<T>(key);
  if (hit !== null) return hit;
  const { value, whole } = await load();
  if (whole) writeCache(key, value);
  return value;
}
