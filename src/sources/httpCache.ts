// Tracker answers kept per URL, so a reload, a year switch or another recap asking the same thing asks the tracker
// nothing. Kept in the Cache API (shared across tabs, far bigger than localStorage); where that is missing (a
// non-secure origin) or throws, in memory for this page only. Only 2xx JSON and 404 answers are kept.

export const SHORT_TTL_MS = 30 * 60 * 1000;
export const PAST_TTL_MS = 7 * 24 * 60 * 60 * 1000;
export const MISS_TTL_MS = 5 * 60 * 1000;
/** Most entries kept; the oldest go first. */
export const MAX_ENTRIES = 2000;
const CACHE_NAME = 'tracker-v1';

export interface Kept {
  /** Fetch time (ms). */
  at: number;
  ttl: number;
  status: number;
  body: string;
}

export interface TrackerStore {
  get(url: string): Promise<Kept | null>;
  put(url: string, k: Kept): Promise<void>;
  /** Drops expired entries, then the oldest past MAX_ENTRIES. */
  prune(now: number): Promise<void>;
}

const startOfYear = (now: number) => Date.UTC(new Date(now).getUTCFullYear(), 0, 1);

/**
 * How long an answer stays good, by what can still change: a date range wholly before this year, or a competition
 * that has ended, never changes (7 days); a 404 is kept briefly; everything else (this year, lists, names) 30 min.
 */
export function ttlFor(url: string, status: number, body: unknown, now = Date.now()): number {
  if (status === 404) return MISS_TTL_MS;
  const u = new URL(url);
  const end = Date.parse(u.searchParams.get('endDate') ?? '');
  if (Number.isFinite(end) && end < startOfYear(now)) return PAST_TTL_MS;
  if (/\/competitions\/\d+$/.test(u.pathname)) {
    const ends = Date.parse(String((body as { endsAt?: unknown } | null)?.endsAt ?? ''));
    if (Number.isFinite(ends) && ends < now) return PAST_TTL_MS;
  }
  return SHORT_TTL_MS;
}

export function memoryStore(cap = MAX_ENTRIES): TrackerStore {
  const m = new Map<string, Kept>();
  return {
    async get(url) {
      return m.get(url) ?? null;
    },
    async put(url, k) {
      m.delete(url);
      m.set(url, k);
      for (const key of m.keys()) {
        if (m.size <= cap) break;
        m.delete(key);
      }
    },
    async prune(now) {
      for (const [k, v] of m) if (now - v.at >= v.ttl) m.delete(k);
    },
  };
}

/** The Cache API store; the entry's metadata rides in headers (`x-url` lets prune work from one matchAll). */
export function cacheApiStore(api: CacheStorage, cap = MAX_ENTRIES): TrackerStore {
  let open: Promise<Cache> | null = null;
  const cache = () => (open ??= api.open(CACHE_NAME));
  const num = (r: Response, h: string) => Number(r.headers.get(h));
  return {
    async get(url) {
      const r = await (await cache()).match(url);
      if (!r) return null;
      return { at: num(r, 'x-at'), ttl: num(r, 'x-ttl'), status: num(r, 'x-status'), body: await r.text() };
    },
    async put(url, k) {
      const headers = { 'content-type': 'application/json', 'x-url': url, 'x-at': String(k.at), 'x-ttl': String(k.ttl), 'x-status': String(k.status) };
      const c = await cache();
      // Delete first so a re-put moves the entry to the end (the order prune drops by).
      await c.delete(url);
      await c.put(url, new Response(k.body, { headers }));
    },
    async prune(now) {
      const c = await cache();
      const all = await c.matchAll();
      const live = all.filter((r) => {
        const url = r.headers.get('x-url');
        if (url && now - num(r, 'x-at') < num(r, 'x-ttl')) return true;
        if (url) void c.delete(url);
        return false;
      });
      for (const r of live.slice(0, Math.max(0, live.length - cap))) void c.delete(r.headers.get('x-url')!);
    },
  };
}

/** Cache API first; any failure there moves this page to memory for good. */
function fallingBack(primary: TrackerStore): TrackerStore {
  let s = primary;
  const run = async <T>(f: (st: TrackerStore) => Promise<T>): Promise<T> => {
    try {
      return await f(s);
    } catch {
      if (s === primary) s = memoryStore();
      return f(s);
    }
  };
  return { get: (u) => run((st) => st.get(u)), put: (u, k) => run((st) => st.put(u, k)), prune: (n) => run((st) => st.prune(n)) };
}

let current: TrackerStore | null = null;

/** This page's store, made (and pruned) on first use. */
export function trackerStore(): TrackerStore {
  if (current) return current;
  const api = (globalThis as { caches?: CacheStorage }).caches;
  current = api ? fallingBack(cacheApiStore(api)) : memoryStore();
  void current.prune(Date.now()).catch(() => {});
  return current;
}

/** Tests: use `s` (a fresh memory store when null). */
export function useTrackerStore(s: TrackerStore | null): void {
  current = s ?? memoryStore();
}
