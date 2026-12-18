import { ALIASES, BOSSES } from '../bosses';
import { keyOf } from '../model';
import { trackerStore, ttlFor } from './httpCache';

export type FailKind = 'not-found' | 'blocked' | 'network' | 'busy' | 'other';

export class TrackerError extends Error {
  constructor(
    readonly kind: FailKind,
    message: string,
  ) {
    super(message);
  }
}

// A rate-limited answer (429) is asked again after Retry-After (or RateLimit-Reset) when the tracker lets the page read
// it, else after these waits; a wait over MAX_WAIT_MS gives up instead. Every other failure is never asked again.
const RETRY_MS = [3000, 8000];
const MAX_WAIT_MS = 20000;
// Per host: no request goes out before this time (set by a 429, so parallel calls wait instead of each hitting it).
const coolUntil = new Map<string, number>();

const wait = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    if (signal?.aborted) return reject(new DOMException('Aborted', 'AbortError'));
    const t = setTimeout(resolve, ms);
    signal?.addEventListener('abort', () => {
      clearTimeout(t);
      reject(new DOMException('Aborted', 'AbortError'));
    });
  });

/** Ms to wait from a 429's Retry-After (seconds or an HTTP date) or RateLimit-Reset (seconds); 0 = not told. */
export function retryAfterMs(headers: Headers, now = Date.now()): number {
  const ra = headers.get('retry-after');
  if (ra) {
    const s = Number(ra);
    if (Number.isFinite(s)) return Math.max(0, s * 1000);
    const at = Date.parse(ra);
    if (!Number.isNaN(at)) return Math.max(0, at - now);
  }
  const reset = Number(headers.get('ratelimit-reset'));
  return reset > 0 ? reset * 1000 : 0;
}

const busy = () => new TrackerError('busy', 'The tracker is busy (too many requests). Try again in a minute.');

const aborted = () => new DOMException('Aborted', 'AbortError');
const notFound = () => new TrackerError('not-found', 'Not found.');

/** One fetch of a URL shared by every caller asking it meanwhile; `waiters` still waiting on it. */
interface Shared {
  promise: Promise<unknown>;
  ctl: AbortController;
  waiters: number;
  onWait: Set<(ms: number) => void>;
}
const inflight = new Map<string, Shared>();

/**
 * GET a JSON document, from the tracker cache (httpCache.ts) when a good answer is kept. Identical requests in flight
 * share one fetch: a caller aborting only leaves it, the fetch itself is aborted once every caller has. `onWait`
 * hears each rate-limit wait (ms) before it starts and 0 once it is over.
 */
export function getJson(url: string, signal?: AbortSignal, onWait?: (ms: number) => void): Promise<unknown> {
  if (signal?.aborted) return Promise.reject(aborted());
  let s = inflight.get(url);
  if (!s) {
    const ctl = new AbortController();
    const listeners = new Set<(ms: number) => void>();
    const shared: Shared = { ctl, waiters: 0, onWait: listeners, promise: Promise.resolve() };
    shared.promise = load(url, ctl.signal, (ms) => listeners.forEach((f) => f(ms))).finally(() => {
      if (inflight.get(url) === shared) inflight.delete(url);
    });
    shared.promise.catch(() => {});
    inflight.set(url, shared);
    s = shared;
  }
  const sh = s;
  sh.waiters++;
  if (onWait) sh.onWait.add(onWait);
  return new Promise((resolve, reject) => {
    let done = false;
    const leave = () => {
      done = true;
      signal?.removeEventListener('abort', onAbort);
      if (onWait) sh.onWait.delete(onWait);
      sh.waiters--;
    };
    const onAbort = () => {
      if (done) return;
      leave();
      reject(aborted());
      if (sh.waiters === 0) {
        if (inflight.get(url) === sh) inflight.delete(url);
        sh.ctl.abort();
      }
    };
    signal?.addEventListener('abort', onAbort, { once: true });
    sh.promise.then(
      (v) => {
        if (done) return;
        leave();
        resolve(v);
      },
      (e) => {
        if (done) return;
        leave();
        reject(e);
      },
    );
  });
}

function parse(status: number, body: string): unknown {
  if (status === 404) throw notFound();
  try {
    return JSON.parse(body);
  } catch {
    throw new TrackerError('other', 'The tracker sent something that is not JSON.');
  }
}

async function load(url: string, signal: AbortSignal, onWait: (ms: number) => void): Promise<unknown> {
  const store = trackerStore();
  const kept = await store.get(url).catch(() => null);
  if (kept && Date.now() - kept.at < kept.ttl) return parse(kept.status, kept.body);
  const host = new URL(url, globalThis.location?.href ?? 'http://localhost/').host;
  let res: Response;
  for (let attempt = 0; ; attempt++) {
    const cool = (coolUntil.get(host) ?? 0) - Date.now();
    if (cool > MAX_WAIT_MS) throw busy();
    if (cool > 0) {
      onWait?.(cool);
      try {
        await wait(cool, signal);
      } finally {
        onWait?.(0);
      }
    }
    try {
      res = await fetch(url, { signal, headers: { Accept: 'application/json' } });
    } catch (e) {
      if ((e as Error).name === 'AbortError') throw e;
      throw new TrackerError('blocked', 'The tracker could not be reached from this page.');
    }
    if (res.status !== 429) break;
    const ms = retryAfterMs(res.headers) || (RETRY_MS[attempt] ?? 0);
    if (attempt >= RETRY_MS.length || ms > MAX_WAIT_MS) {
      coolUntil.set(host, Date.now() + Math.max(ms, RETRY_MS[RETRY_MS.length - 1]!));
      throw busy();
    }
    coolUntil.set(host, Math.max(coolUntil.get(host) ?? 0, Date.now() + ms));
  }
  const keep = (status: number, body: string, value: unknown) => {
    const at = Date.now();
    void store.put(url, { at, ttl: ttlFor(url, status, value, at), status, body }).catch(() => {});
  };
  if (res.status === 404) {
    keep(404, '', null);
    throw notFound();
  }
  if (!res.ok) throw new TrackerError('other', `The tracker answered ${res.status}.`);
  let body: string;
  try {
    body = await res.text();
  } catch (e) {
    if ((e as Error).name === 'AbortError') throw e;
    throw new TrackerError('blocked', 'The tracker could not be reached from this page.');
  }
  const value = parse(res.status, body);
  keep(res.status, body, value);
  return value;
}

/** A load so far: calls settled of calls known (the total only grows), what it is on, and a rate-limit wait (ms). */
export interface LoadProgress {
  done: number;
  total: number;
  note: string;
  waitMs: number;
}
export type OnProgress = (p: LoadProgress) => void;

/** Counts a load's calls for `on` (without one it only asks). */
export function tally(on?: OnProgress) {
  let done = 0;
  let total = 0;
  let waitMs = 0;
  let note: () => string = () => '';
  const send = () => on?.({ done, total, note: note(), waitMs });
  const onWait = (ms: number) => {
    waitMs = ms;
    send();
  };
  return {
    /** `n` more calls are about to go out; `what`, when given, is what the load is on from now. */
    expect(n: number, what?: string | (() => string)) {
      total += n;
      if (what !== undefined) note = typeof what === 'string' ? () => what : what;
      send();
    },
    /** getJson, counted once it settles (`then` runs first, e.g. to move the note on). */
    get(url: string, signal?: AbortSignal, then?: () => void): Promise<unknown> {
      return getJson(url, signal, onWait).finally(() => {
        done++;
        then?.();
        send();
      });
    },
  };
}

/** Boss keys of competition metrics (one list per competition), most competitions first. */
export function bossesOf(metrics: string[][]): string[] {
  const n = new Map<string, number>();
  for (const ms of metrics) {
    for (const k of new Set(ms.map((m) => ALIASES[keyOf(m)] ?? keyOf(m)))) if (BOSSES[k]) n.set(k, (n.get(k) ?? 0) + 1);
  }
  return [...n].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([k]) => k);
}

export const num =(v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? v : Number(v) || 0);

/**
 * A page of the newest entries (achievements, name changes, joins) covers the whole year when it was not full or its
 * oldest entry is from before the year: then a count of the year's entries is the real count, else "latest" only.
 */
export function coversYear(dates: Date[], pageSize: number, year: number): boolean {
  if (dates.length < pageSize) return true;
  const oldest = Math.min(...dates.map((d) => d.getTime()));
  return oldest < Date.UTC(year, 0, 1);
}
