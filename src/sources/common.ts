import { ALIASES, BOSSES } from '../bosses';
import { keyOf } from '../model';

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

/**
 * GET a JSON document; network and CORS refusals both surface as a TypeError from fetch. `onWait` hears each
 * rate-limit wait (ms) before it starts and 0 once it is over.
 */
export async function getJson(url: string, signal?: AbortSignal, onWait?: (ms: number) => void): Promise<unknown> {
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
  if (res.status === 404) throw new TrackerError('not-found', 'Not found.');
  if (!res.ok) throw new TrackerError('other', `The tracker answered ${res.status}.`);
  try {
    return await res.json();
  } catch {
    throw new TrackerError('other', 'The tracker sent something that is not JSON.');
  }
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
