// The global recap counter: an optional votes-style endpoint (VITE_COUNTER_URL). POST votes/recap-player or
// votes/recap-group counts one recap (once per browser, per recap, per day); GET votes/recap answers both totals.
// Unset: no requests, nothing shown.
// Nothing here may delay or break a recap: every failure is ignored.

export type CountKind = 'player' | 'group';
export interface Totals {
  player: number;
  group: number;
}

type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem' | 'key' | 'length'>;

export interface CounterDeps {
  base: string | undefined;
  fetch?: typeof fetch;
  local?: () => Store | null;
  session?: () => Store | null;
  now?: () => number;
}

const POLL: Record<CountKind, string> = { player: 'recap-player', group: 'recap-group' };
const COUNTED = 'recap.counted.';
const TOTALS_KEY = 'recap.counter';
const TOTALS_MS = 5 * 60 * 1000;

/** A poll's view count from a votes answer ({ success, results: { view } }), else null. */
export function viewsOf(body: unknown): number | null {
  if (!body || typeof body !== 'object') return null;
  const b = body as { success?: unknown; results?: unknown };
  if (b.success !== true || !b.results || typeof b.results !== 'object') return null;
  const v = (b.results as { view?: unknown }).view;
  const n = v === undefined ? 0 : typeof v === 'number' ? v : typeof v === 'string' && /^\d+$/.test(v) ? Number(v) : NaN;
  return Number.isFinite(n) && n >= 0 ? n : null;
}

/** Both totals from GET votes/recap ({ success, results: { player, group } }), else null. */
export function totalsOf(body: unknown): Totals | null {
  if (!body || typeof body !== 'object') return null;
  const b = body as { success?: unknown; results?: unknown };
  if (b.success !== true || !b.results || typeof b.results !== 'object') return null;
  const r = b.results as { player?: unknown; group?: unknown };
  const n = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : null);
  const player = n(r.player);
  const group = n(r.group);
  return player === null || group === null ? null : { player, group };
}

const day = (ms: number) => new Date(ms).toISOString().slice(0, 10);

const store = (get: () => Storage): (() => Store | null) => () => {
  try {
    return get();
  } catch {
    return null;
  }
};

export function createCounter(deps: CounterDeps) {
  const base = deps.base?.trim().replace(/\/+$/, '') || null;
  const doFetch = deps.fetch ?? ((...a: Parameters<typeof fetch>) => fetch(...a));
  const local = deps.local ?? store(() => localStorage);
  const session = deps.session ?? store(() => sessionStorage);
  const now = deps.now ?? (() => Date.now());
  let totals: Partial<Totals> = {};
  let asked: Promise<void> | null = null;
  const listeners = new Set<() => void>();

  const both = (): Totals | null => (totals.player !== undefined && totals.group !== undefined ? { player: totals.player, group: totals.group } : null);
  const changed = () => {
    const t = both();
    if (t) {
      try {
        session()?.setItem(TOTALS_KEY, JSON.stringify({ at: now(), ...t }));
      } catch {
        // full or blocked: kept in memory only
      }
    }
    listeners.forEach((f) => f());
  };
  const call = async (poll: string, post: boolean): Promise<unknown> => {
    const res = await doFetch(`${base}/votes/${poll}`, {
      method: post ? 'POST' : 'GET',
      credentials: 'omit',
      ...(post ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ choice: 'view' }) } : {}),
    });
    return res.ok ? res.json() : null;
  };

  return {
    enabled: !!base,
    /** Both totals, once known. */
    totals: both,
    /** Called whenever the totals change; returns the unsubscribe. */
    listen(f: () => void): () => void {
      listeners.add(f);
      return () => listeners.delete(f);
    },
    /** Asks the totals once per page load (or reads them from this tab's last 5 minutes). */
    load(): Promise<void> {
      if (!base) return Promise.resolve();
      if (asked) return asked;
      asked = (async () => {
        try {
          const kept = JSON.parse(session()?.getItem(TOTALS_KEY) ?? 'null') as ({ at: number } & Totals) | null;
          if (kept && now() - kept.at < TOTALS_MS && Number.isFinite(kept.player) && Number.isFinite(kept.group)) {
            totals = { player: kept.player, group: kept.group, ...totals };
            listeners.forEach((f) => f());
            return;
          }
        } catch {
          // unreadable: asked again
        }
        const got = totalsOf(await call('recap', false));
        if (!got) return;
        // A count made while this was asked is newer.
        totals = { ...got, ...totals };
        changed();
      })().catch(() => {});
      return asked;
    },
    /** Counts one recap (`target`: a player name or group id) unless this browser counted it today. */
    async count(kind: CountKind, source: string, target: string, year: number): Promise<void> {
      if (!base) return;
      try {
        const ls = local();
        if (!ls) return;
        const today = day(now());
        const key = `${COUNTED}${kind}.${source}.${target.toLowerCase()}.${year}.${today}`;
        if (ls.getItem(key)) return;
        // Days gone by are dropped, so the marks never pile up.
        for (let i = ls.length - 1; i >= 0; i--) {
          const k = ls.key(i);
          if (k?.startsWith(COUNTED) && !k.endsWith(`.${today}`)) ls.removeItem(k);
        }
        ls.setItem(key, '1');
        // The answer holds that kind's fresh total, counted or not (a per-address cap may skip the count).
        const n = viewsOf(await call(POLL[kind], true));
        if (n !== null) totals[kind] = n;
        else if (totals[kind] !== undefined) totals[kind]! += 1;
        changed();
      } catch {
        // the recap never hears of it
      }
    },
  };
}

export type Counter = ReturnType<typeof createCounter>;

export const counter = createCounter({ base: import.meta.env.VITE_COUNTER_URL as string | undefined });

/** "9,876 players, 1 group". */
export const countParts = (t: Totals) =>
  `${t.player.toLocaleString('en-US')} ${t.player === 1 ? 'player' : 'players'}, ${t.group.toLocaleString('en-US')} ${t.group === 1 ? 'group' : 'groups'}`;

/** "12,345 recaps made: 9,876 players, 2,469 groups". */
export const countLine = (t: Totals) => `${(t.player + t.group).toLocaleString('en-US')} recaps made: ${countParts(t)}`;
