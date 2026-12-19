import { afterEach, describe, expect, it, vi } from 'vitest';
import { cached, cacheKey, CACHE_TTL_MS, readCache, writeCache } from './cache';
import { buildGroupRecap } from './groupCards';
import { bossesOf, coversYear, retryAfterMs } from './sources/common';
import {
  parseGroupHits, parseWom, parseWomGroup, tableTop, winnersToAsk, womGroupCalls, womPlayerCalls, WINNERS,
} from './sources/wom';

const gainedWith = (xp: [number, number], kills: [number, number] = [0, 0]) => ({
  data: {
    skills: { overall: { experience: { start: xp[0], end: xp[1] } } },
    bosses: { vorkath: { kills: { start: kills[0], end: kills[1] } } },
    activities: { clue_scrolls_all: { score: { start: -1, end: -1 } } },
  },
});

describe('womPlayerCalls', () => {
  it('asks everything a card can use when xp was gained, and never the profile', () => {
    const c = womPlayerCalls('Zezima', 2026, gainedWith([100, 500]));
    expect(Object.keys(c).sort()).toEqual(['achievements', 'competitions', 'names', 'records', 'timeline']);
    expect(c.timeline).toMatch(/\/players\/Zezima\/snapshots\/timeline\?metric=overall&startDate=2026-01-01/);
    expect(Object.values(c).some((u) => /\/players\/Zezima$/.test(u!))).toBe(false);
  });
  it('skips the timeline without xp, and achievements and records with nothing gained', () => {
    expect(Object.keys(womPlayerCalls('a', 2026, gainedWith([500, 500], [3, 9]))).sort()).toEqual(['achievements', 'competitions', 'names', 'records']);
    expect(Object.keys(womPlayerCalls('a', 2026, gainedWith([500, 500]))).sort()).toEqual(['competitions', 'names']);
    // An unranked start (-1) is no gain by itself.
    expect(Object.keys(womPlayerCalls('a', 2026, gainedWith([500, 500], [-1, -1]))).sort()).toEqual(['competitions', 'names']);
  });
});

describe('parseWom display name', () => {
  it('takes the spelling from the newest approved name change to that name', () => {
    const d = parseWom('zez ima', 2026, gainedWith([0, 0]), {
      names: [
        { oldName: 'Old', newName: 'Zez Ima', status: 'approved', resolvedAt: '2025-02-02T00:00:00Z' },
        { oldName: 'Zez Ima', newName: 'Else', status: 'denied', createdAt: '2026-02-02T00:00:00Z' },
      ],
    });
    expect(d.name).toBe('Zez Ima');
    expect(parseWom('nobody', 2026, gainedWith([0, 0])).name).toBe('nobody');
  });
});

describe('group request plan', () => {
  it('asks a fixed set of seven calls, three metrics, each page at 50', () => {
    const c = womGroupCalls(145, 2026);
    expect(Object.keys(c)).toHaveLength(7);
    expect([c.xp, c.ehp, c.ehb].map((u) => new URL(u).searchParams.get('metric'))).toEqual(['overall', 'ehp', 'ehb']);
    expect(c.achievements).toMatch(/limit=50$/);
  });
  it('asks the top of only the latest few finished competitions of the year', () => {
    const comp = (id: number, end: string) => ({ id, endsAt: end });
    const ids = winnersToAsk(
      [comp(1, '2026-01-05T00:00:00Z'), comp(2, '2026-03-05T00:00:00Z'), comp(3, '2026-06-05T00:00:00Z'),
        comp(4, '2026-09-05T00:00:00Z'), comp(5, '2026-12-30T00:00:00Z'), comp(6, '2025-12-30T00:00:00Z')],
      2026,
      Date.parse('2026-12-17T00:00:00Z'),
    );
    expect(ids).toEqual([4, 3, 2]);
    expect(ids.length).toBe(WINNERS);
  });
});

describe('coversYear', () => {
  it('trusts a page that was not full or reaches back past the year', () => {
    const d = (s: string) => new Date(s);
    expect(coversYear([d('2026-05-01T00:00:00Z')], 50, 2026)).toBe(true);
    expect(coversYear([d('2026-05-01T00:00:00Z'), d('2026-04-01T00:00:00Z')], 2, 2026)).toBe(false);
    expect(coversYear([d('2026-05-01T00:00:00Z'), d('2025-04-01T00:00:00Z')], 2, 2026)).toBe(true);
  });
});

describe('retryAfterMs', () => {
  it('reads seconds, an HTTP date or RateLimit-Reset', () => {
    expect(retryAfterMs(new Headers({ 'retry-after': '7' }))).toBe(7000);
    expect(retryAfterMs(new Headers({ 'retry-after': 'Thu, 17 Dec 2026 10:00:30 GMT' }), Date.parse('2026-12-17T10:00:00Z'))).toBe(30000);
    expect(retryAfterMs(new Headers({ 'ratelimit-reset': '12' }))).toBe(12000);
    expect(retryAfterMs(new Headers())).toBe(0);
  });
});

describe('bossesOf', () => {
  it('maps competition metrics onto boss keys, most competitions first', () => {
    expect(bossesOf([['vorkath', 'overall'], ['Vorkath'], ['chambers_of_xeric', 'tombs_of_amascut'], ['ehb']])).toEqual([
      'vorkath', 'chambers_of_xeric', 'tombs_of_amascut',
    ]);
  });
});

describe('parseGroupHits', () => {
  it('puts the exact name first, then the biggest', () => {
    const hits = parseGroupHits(
      [{ id: 2, name: 'Iron Clan Two', memberCount: 400 }, { id: 1, name: 'Iron Clan', memberCount: 50 }, { id: 0, name: 'bad' }],
      'iron clan',
    );
    expect(hits.map((g) => g.id)).toEqual([1, 2]);
  });
});

const player = (name: string, type = 'ironman', ttm = 10) => ({ displayName: name, type, exp: 1000, ttm });
const womRaw = () => ({
  xp: [
    { player: player('A'), data: { gained: 5_000_000 } },
    { player: player('B', 'regular', 0), data: { gained: 1_000_000 } },
    { player: player('C', 'hardcore'), data: { gained: 0 } },
  ],
  ehp: [{ player: player('A'), data: { gained: 20.5 } }, { player: player('B'), data: { gained: 4 } }],
  ehb: [{ player: player('B'), data: { gained: 30 } }, { player: player('C'), data: { gained: 2 } }],
  achievements: [
    { name: '99 Slayer', createdAt: '2026-05-01T00:00:00Z', player: player('A') },
    { name: 'Old one', createdAt: '2025-05-01T00:00:00Z', player: player('B') },
  ],
  competitions: [
    { id: 11, title: 'Vorkath week', metric: 'vorkath', startsAt: '2026-03-01T00:00:00Z', endsAt: '2026-03-08T00:00:00Z', participantCount: 3, groupId: 145, group: { name: 'Clan' } },
    { id: 12, title: 'Raids', metric: 'chambers_of_xeric', metrics: [{ metric: 'chambers_of_xeric' }, { metric: 'vorkath' }], startsAt: '2026-06-01T00:00:00Z', endsAt: '2026-06-08T00:00:00Z', participantCount: 3 },
    { id: 10, title: 'Old', metric: 'slayer', startsAt: '2024-03-01T00:00:00Z', endsAt: '2024-03-08T00:00:00Z' },
  ],
  names: [{ oldName: 'x', newName: 'y', status: 'approved', resolvedAt: '2026-02-02T00:00:00Z' }],
  activity: [
    { type: 'joined', createdAt: '2026-04-01T00:00:00Z', player: player('C') },
    { type: 'left', createdAt: '2026-03-01T00:00:00Z', player: player('D') },
    { type: 'joined', createdAt: '2025-03-01T00:00:00Z', player: player('E') },
  ],
  tables: {
    11: { type: 'classic', participations: [{ player: player('B'), progress: { gained: 9 } }, { player: player('A'), progress: { gained: 40 } }] },
    12: { type: 'team', participations: [
      { teamName: 'Red', player: player('A'), progress: { gained: 10 } },
      { teamName: 'Blue', player: player('B'), progress: { gained: 15 } },
      { teamName: 'Red', player: player('C'), progress: { gained: 10 } },
    ] },
  },
});

describe('parseWomGroup', () => {
  it('sums the year, ranks the gainers and reads the pages', () => {
    const g = parseWomGroup(145, 'Clan', 2026, womRaw());
    expect(g.members).toBe(3);
    expect(g.types).toEqual({ ironman: 1, regular: 1, hardcore: 1 });
    expect(g.maxed).toBe(1);
    expect(g.xp).toEqual({ total: 6_000_000, active: 2, top: [{ name: 'A', value: 5_000_000 }, { name: 'B', value: 1_000_000 }] });
    expect(g.ehb!.top[0]).toEqual({ name: 'B', value: 30 });
    expect(g.achievements).toEqual({ items: [{ who: 'A', what: '99 Slayer', date: new Date('2026-05-01T00:00:00Z') }], all: true });
    expect(g.competitions!.map((c) => [c.title, c.top?.name, c.top?.team])).toEqual([['Raids', 'Red', true], ['Vorkath week', 'A', undefined]]);
    expect(g.joined!.items.map((j) => j.name)).toEqual(['C']);
    expect(g.left).toBe(1);
    expect(g.names!.items).toHaveLength(1);
    expect(g.bosses).toEqual(['vorkath', 'chambers_of_xeric']);
  });
  it('builds cards only for data that exists', () => {
    const full = buildGroupRecap(parseWomGroup(145, 'Clan', 2026, womRaw()), 'Wise Old Man', 1);
    expect(full.cards.map((c) => c.id)).toEqual(['year', 'mvp', 'bossers', 'members', 'milestones', 'competitions', 'summary']);
    expect(full.ring.slice(0, 2)).toEqual(['vorkath', 'olm']);
    const bare = buildGroupRecap(parseWomGroup(1, 'Quiet', 2026, { xp: [{ player: player('A'), data: { gained: 0 } }] }), 'Wise Old Man', 1);
    expect(bare.cards.map((c) => c.id)).toEqual(['year', 'members', 'summary']);
    expect(bare.ring.length).toBeGreaterThan(0);
  });
  it('lists every competition and gainer, its reading time that of the lines in view', () => {
    const raw = womRaw();
    raw.competitions = Array.from({ length: 78 }, (_, i) => ({ id: 100 + i, title: `C${i}`, metric: 'slayer', startsAt: '2026-03-01T00:00:00Z', endsAt: '2026-03-08T00:00:00Z' })) as typeof raw.competitions;
    raw.xp = Array.from({ length: 30 }, (_, i) => ({ player: player(`P${i}`), data: { gained: 1000 * (i + 1) } }));
    const r = buildGroupRecap(parseWomGroup(145, 'Clan', 2026, raw), 'Wise Old Man', 1);
    const comps = r.cards.find((c) => c.id === 'competitions')!;
    const held = comps.views[0]!;
    expect(held.kind === 'list' && held.items.length).toBe(78);
    expect(comps.ms).toBeLessThan(30000);
    const mvp = r.cards.find((c) => c.id === 'mvp')!.views[1]!;
    expect(mvp.kind === 'list' && mvp.items.length).toBe(30);
  });
});

describe('tableTop', () => {
  it('is empty without participants', () => {
    expect(tableTop(undefined)).toBeUndefined();
    expect(tableTop({ participations: [] })).toBeUndefined();
  });
});

describe('cache', () => {
  const mem = new Map<string, string>();
  const fake = {
    get length() { return mem.size; },
    key: (i: number) => [...mem.keys()][i] ?? null,
    getItem: (k: string) => mem.get(k) ?? null,
    setItem: (k: string, v: string) => void mem.set(k, v),
    removeItem: (k: string) => void mem.delete(k),
    clear: () => mem.clear(),
  };
  vi.stubGlobal('localStorage', fake);
  afterEach(() => mem.clear());

  it('gives dates back as dates and forgets after the TTL', () => {
    const key = cacheKey('player', 'wom', 'Zezima', 2026);
    expect(key).toBe('recap.cache.player:wom:zezima:2026');
    writeCache(key, { at: new Date('2026-01-01T00:00:00.000Z'), n: 1 }, 1000);
    expect(readCache<{ at: Date }>(key, 2000)!.at).toBeInstanceOf(Date);
    expect(readCache(key, 1000 + CACHE_TTL_MS)).toBeNull();
    expect(mem.has(key)).toBe(false);
  });
  it('asks once while cached and keeps only whole answers', async () => {
    let calls = 0;
    const load = (whole: boolean) => async () => ({ value: ++calls, whole });
    expect(await cached('recap.cache.k', load(false))).toBe(1);
    expect(await cached('recap.cache.k', load(true))).toBe(2);
    expect(await cached('recap.cache.k', load(true))).toBe(2);
    expect(calls).toBe(2);
  });
});
