import { describe, expect, it } from 'vitest';
import { countLine, createCounter, totalsOf, viewsOf } from './counter';

class MemStore {
  m = new Map<string, string>();
  get length() {
    return this.m.size;
  }
  key(i: number) {
    return [...this.m.keys()][i] ?? null;
  }
  getItem(k: string) {
    return this.m.get(k) ?? null;
  }
  setItem(k: string, v: string) {
    this.m.set(k, v);
  }
  removeItem(k: string) {
    this.m.delete(k);
  }
}

function rig(base: string | undefined, start = Date.UTC(2026, 11, 19, 10)) {
  const calls: { url: string; init?: RequestInit }[] = [];
  const views = { 'recap-player': 41, 'recap-group': 9 } as Record<string, number>;
  let t = start;
  const local = new MemStore();
  const session = new MemStore();
  const c = createCounter({
    base,
    local: () => local,
    session: () => session,
    now: () => t,
    fetch: (async (url: string, init?: RequestInit) => {
      calls.push({ url, init });
      const poll = url.split('/').pop()!;
      if (poll === 'recap') {
        return new Response(JSON.stringify({ success: true, results: { player: views['recap-player'], group: views['recap-group'] } }), { status: 200 });
      }
      views[poll]! += 1;
      return new Response(JSON.stringify({ success: true, counted: true, results: { view: views[poll] } }), { status: 200 });
    }) as typeof fetch,
  });
  return { c, calls, local, session, later: (ms: number) => (t += ms) };
}

describe('viewsOf', () => {
  it('reads the view count of a votes answer', () => {
    expect(viewsOf({ success: true, results: { yes: 0, no: 0, view: 12 } })).toBe(12);
    expect(viewsOf({ success: true, results: { yes: 0, no: 0, view: '7' } })).toBe(7);
    // Over the per-address cap: not counted, the total still shown.
    expect(viewsOf({ success: true, counted: false, results: { view: 30 } })).toBe(30);
    // A poll nobody pinged yet has no view row.
    expect(viewsOf({ success: true, results: { yes: 0, no: 0 } })).toBe(0);
  });
  it('refuses anything else', () => {
    expect(viewsOf(null)).toBeNull();
    expect(viewsOf({ success: false, error: 'Poll not found' })).toBeNull();
    expect(viewsOf({ success: true, results: { view: -1 } })).toBeNull();
    expect(viewsOf({ success: true, results: { view: 'x' } })).toBeNull();
    expect(viewsOf({ success: true })).toBeNull();
  });
});

describe('totalsOf', () => {
  it('reads both totals', () => {
    expect(totalsOf({ success: true, results: { player: 5, group: 2 } })).toEqual({ player: 5, group: 2 });
    expect(totalsOf({ success: true, results: { player: 5 } })).toBeNull();
    expect(totalsOf({ success: true, results: { player: '5', group: 2 } })).toBeNull();
    expect(totalsOf({ success: false })).toBeNull();
    expect(totalsOf('nope')).toBeNull();
  });
});

describe('counter', () => {
  it('is off without a base: no requests, no totals', async () => {
    for (const base of [undefined, '', '  ']) {
      const { c, calls } = rig(base);
      expect(c.enabled).toBe(false);
      await c.load();
      await c.count('player', 'wom', 'Zezima', 2026);
      expect(calls).toHaveLength(0);
      expect(c.totals()).toBeNull();
    }
  });

  it('counts a recap once per browser per day', async () => {
    const { c, calls, later } = rig('https://counter.example/api/');
    await c.count('player', 'wom', 'Zezima', 2026);
    await c.count('player', 'wom', 'zezima', 2026);
    expect(calls.filter((x) => x.init?.method === 'POST')).toHaveLength(1);
    const post = calls[0]!;
    expect(post.url).toBe('https://counter.example/api/votes/recap-player');
    expect(post.init?.credentials).toBe('omit');
    expect(post.init?.body).toBe('{"choice":"view"}');
    // Another recap, year or tracker is its own count.
    await c.count('player', 'wom', 'Zezima', 2025);
    await c.count('player', 'cml', 'Zezima', 2026);
    await c.count('group', 'wom', '7154', 2026);
    expect(calls.filter((x) => x.init?.method === 'POST')).toHaveLength(4);
    // The next day counts again, and yesterday's marks are dropped.
    later(24 * 3600 * 1000);
    await c.count('player', 'wom', 'Zezima', 2026);
    expect(calls.filter((x) => x.init?.method === 'POST')).toHaveLength(5);
  });

  it('drops marks of days gone by', async () => {
    const { c, local, later } = rig('https://counter.example');
    await c.count('player', 'wom', 'a', 2026);
    later(24 * 3600 * 1000);
    await c.count('player', 'wom', 'b', 2026);
    expect([...local.m.keys()]).toEqual(['recap.counted.player.wom.b.2026.2026-12-20']);
  });

  it('asks the totals once and keeps them for 5 minutes', async () => {
    const r = rig('https://counter.example');
    await r.c.load();
    await r.c.load();
    expect(r.calls.map((x) => x.url)).toEqual(['https://counter.example/votes/recap']);
    expect(r.calls[0]!.init?.method).toBe('GET');
    expect(r.c.totals()).toEqual({ player: 41, group: 9 });
    expect(countLine(r.c.totals()!)).toBe('50 recaps made: 41 players, 9 groups');
    // A new page load in the same tab reads the kept totals.
    const again = createCounter({ base: 'https://counter.example', session: () => r.session, local: () => r.local, now: () => Date.UTC(2026, 11, 19, 10, 4), fetch: (() => Promise.reject(new Error('asked'))) as typeof fetch });
    await again.load();
    expect(again.totals()).toEqual({ player: 41, group: 9 });
  });

  it('shows the count it made', async () => {
    const { c } = rig('https://counter.example');
    await c.load();
    let heard = 0;
    c.listen(() => heard++);
    await c.count('group', 'wom', '7154', 2026);
    expect(c.totals()).toEqual({ player: 41, group: 10 });
    expect(heard).toBe(1);
  });

  it('ignores errors', async () => {
    const c = createCounter({ base: 'https://counter.example', local: () => new MemStore(), session: () => new MemStore(), fetch: (() => Promise.reject(new Error('down'))) as typeof fetch });
    await c.load();
    await c.count('player', 'wom', 'x', 2026);
    expect(c.totals()).toBeNull();
  });
});
