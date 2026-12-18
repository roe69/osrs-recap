import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cacheKey, CACHE_TTL_MS, readCache, recapTtl, writeCache } from './cache';
import { getJson, tally, TrackerError, type LoadProgress } from './sources/common';
import {
  cacheApiStore, memoryStore, MISS_TTL_MS, PAST_TTL_MS, SHORT_TTL_MS, ttlFor, useTrackerStore, type TrackerStore,
} from './sources/httpCache';

const NOW = Date.UTC(2026, 11, 19, 12);
const API = 'https://api.wiseoldman.net/v2';
const range = (y: number) => `startDate=${new Date(Date.UTC(y, 0, 1)).toISOString()}&endDate=${new Date(Date.UTC(y + 1, 0, 1) - 1).toISOString()}`;

describe('ttlFor', () => {
  it('keeps a past year 7 days, this year 30 min', () => {
    expect(ttlFor(`${API}/players/a/gained?${range(2025)}`, 200, {}, NOW)).toBe(PAST_TTL_MS);
    expect(ttlFor(`${API}/groups/1/gained?metric=ehp&${range(2025)}`, 200, [], NOW)).toBe(PAST_TTL_MS);
    expect(ttlFor(`${API}/players/a/gained?${range(2026)}`, 200, {}, NOW)).toBe(SHORT_TTL_MS);
  });
  it('keeps lists and names 30 min, a 404 5 min', () => {
    expect(ttlFor(`${API}/players/a/names`, 200, [], NOW)).toBe(SHORT_TTL_MS);
    expect(ttlFor(`${API}/groups?name=x&limit=10`, 200, [], NOW)).toBe(SHORT_TTL_MS);
    expect(ttlFor(`${API}/players/a/gained?${range(2025)}`, 404, null, NOW)).toBe(MISS_TTL_MS);
  });
  it('keeps an ended competition 7 days, a running one 30 min', () => {
    expect(ttlFor(`${API}/competitions/9`, 200, { endsAt: '2026-03-08T00:00:00Z' }, NOW)).toBe(PAST_TTL_MS);
    expect(ttlFor(`${API}/competitions/9`, 200, { endsAt: '2026-12-25T00:00:00Z' }, NOW)).toBe(SHORT_TTL_MS);
    expect(ttlFor(`${API}/competitions/9`, 200, null, NOW)).toBe(SHORT_TTL_MS);
  });
});

// A fetch answered by hand; a call still open when its signal aborts rejects as an abort.
interface Call {
  url: string;
  signal: AbortSignal;
  answer(status: number, body?: unknown): void;
}
let calls: Call[] = [];
let store: TrackerStore;
const tick = () => new Promise((r) => setTimeout(r, 0));

beforeEach(() => {
  calls = [];
  store = memoryStore();
  useTrackerStore(store);
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(NOW);
  vi.stubGlobal('fetch', (url: string, init: { signal?: AbortSignal }) =>
    new Promise<Response>((resolve, reject) => {
      init.signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')));
      calls.push({ url, signal: init.signal!, answer: (status, body = []) => resolve(new Response(JSON.stringify(body), { status })) });
    }),
  );
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('getJson cache', () => {
  it('shares one fetch between two callers asking the same URL', async () => {
    const a = getJson(`${API}/players/a/names`);
    const b = getJson(`${API}/players/a/names`);
    await tick();
    expect(calls).toHaveLength(1);
    calls[0]!.answer(200, [{ n: 1 }]);
    expect(await a).toEqual([{ n: 1 }]);
    expect(await b).toEqual([{ n: 1 }]);
  });

  it('one caller aborting leaves the fetch to the other; all aborting aborts it', async () => {
    const one = new AbortController();
    const a = getJson(`${API}/players/b/names`, one.signal);
    const b = getJson(`${API}/players/b/names`);
    await tick();
    one.abort();
    await expect(a).rejects.toThrow('Aborted');
    expect(calls[0]!.signal.aborted).toBe(false);
    calls[0]!.answer(200, [1]);
    expect(await b).toEqual([1]);

    const x = new AbortController();
    const y = new AbortController();
    const c = getJson(`${API}/players/c/names`, x.signal);
    const d = getJson(`${API}/players/c/names`, y.signal);
    await tick();
    x.abort();
    y.abort();
    await expect(c).rejects.toThrow('Aborted');
    await expect(d).rejects.toThrow('Aborted');
    expect(calls[1]!.signal.aborted).toBe(true);
  });

  it('asks a kept answer nothing, a past year for 7 days, this year for 30 min', async () => {
    const past = `${API}/players/d/gained?${range(2025)}`;
    const now = `${API}/players/d/gained?${range(2026)}`;
    const p = getJson(past);
    const n = getJson(now);
    await tick();
    calls[0]!.answer(200, { y: 2025 });
    calls[1]!.answer(200, { y: 2026 });
    await Promise.all([p, n]);
    await tick();
    vi.setSystemTime(NOW + SHORT_TTL_MS + 1);
    expect(await getJson(past)).toEqual({ y: 2025 });
    const again = getJson(now);
    await tick();
    expect(calls).toHaveLength(3);
    calls[2]!.answer(200, { y: 2026, again: true });
    expect(await again).toEqual({ y: 2026, again: true });
  });

  it('keeps a 404 for 5 min, never a 500', async () => {
    const url = `${API}/players/typo/names`;
    const a = getJson(url);
    await tick();
    calls[0]!.answer(404);
    await expect(a).rejects.toMatchObject({ kind: 'not-found' });
    await tick();
    await expect(getJson(url)).rejects.toBeInstanceOf(TrackerError);
    expect(calls).toHaveLength(1);
    vi.setSystemTime(NOW + MISS_TTL_MS + 1);
    const b = getJson(url);
    await tick();
    expect(calls).toHaveLength(2);
    calls[1]!.answer(500);
    await expect(b).rejects.toMatchObject({ kind: 'other' });
    await tick();
    const c = getJson(url);
    await tick();
    expect(calls).toHaveLength(3);
    calls[2]!.answer(200, []);
    await c;
  });

  it('counts a cached call as done', async () => {
    const url = `${API}/players/e/competitions`;
    const first = getJson(url);
    await tick();
    calls[0]!.answer(200, []);
    await first;
    await tick();
    const seen: LoadProgress[] = [];
    const t = tally((p) => seen.push(p));
    t.expect(1);
    await t.get(url);
    expect(calls).toHaveLength(1);
    expect(seen.at(-1)).toMatchObject({ done: 1, total: 1 });
  });
});

// A Cache API stand-in: one ordered map of URL -> Response.
function fakeCaches(): CacheStorage {
  const m = new Map<string, Response>();
  const cache = {
    async match(url: string) {
      return m.get(url)?.clone();
    },
    async put(url: string, r: Response) {
      m.delete(url);
      m.set(url, r);
    },
    async delete(url: string) {
      return m.delete(url);
    },
    async matchAll() {
      return [...m.values()].map((r) => r.clone());
    },
    async keys() {
      return [...m.keys()];
    },
  };
  return { open: async () => cache } as unknown as CacheStorage;
}

describe('Cache API store', () => {
  it('keeps the metadata and prunes expired, then the oldest past the cap', async () => {
    const s = cacheApiStore(fakeCaches(), 2);
    await s.put('https://x/1', { at: 0, ttl: 10, status: 200, body: '1' });
    await s.put('https://x/2', { at: 0, ttl: 1000, status: 200, body: '2' });
    await s.put('https://x/3', { at: 0, ttl: 1000, status: 404, body: '' });
    await s.put('https://x/4', { at: 0, ttl: 1000, status: 200, body: '4' });
    expect(await s.get('https://x/3')).toEqual({ at: 0, ttl: 1000, status: 404, body: '' });
    await s.prune(100);
    await tick();
    expect(await s.get('https://x/1')).toBeNull();
    expect(await s.get('https://x/2')).toBeNull();
    expect((await s.get('https://x/4'))!.body).toBe('4');
  });
});

describe('recap cache', () => {
  // localStorage holding at most `room` characters of values.
  function smallStorage(room: number): Storage {
    const m = new Map<string, string>();
    const used = () => [...m.values()].reduce((t, v) => t + v.length, 0);
    return {
      get length() {
        return m.size;
      },
      key: (i: number) => [...m.keys()][i] ?? null,
      getItem: (k: string) => m.get(k) ?? null,
      setItem(k: string, v: string) {
        if (used() - (m.get(k)?.length ?? 0) + v.length > room) throw new DOMException('full', 'QuotaExceededError');
        m.set(k, v);
      },
      removeItem: (k: string) => void m.delete(k),
      clear: () => m.clear(),
    };
  }

  it('keeps a past year 7 days and drops only the oldest when full', () => {
    expect(recapTtl(2025, NOW)).toBe(PAST_TTL_MS);
    expect(recapTtl(2026, NOW)).toBe(CACHE_TTL_MS);
    vi.stubGlobal('localStorage', smallStorage(150));
    const big = 'x'.repeat(40);
    writeCache(cacheKey('a'), big, 1, PAST_TTL_MS);
    writeCache(cacheKey('b'), big, 2, PAST_TTL_MS);
    writeCache(cacheKey('c'), big, 3, PAST_TTL_MS);
    expect(readCache(cacheKey('a'), 4)).toBeNull();
    expect(readCache(cacheKey('b'), 4)).toBe(big);
    expect(readCache(cacheKey('c'), 4)).toBe(big);
    expect(readCache(cacheKey('c'), 3 + CACHE_TTL_MS + 1)).toBe(big);
  });
});
