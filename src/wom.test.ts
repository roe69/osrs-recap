import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TrackerError, type LoadProgress } from './sources/common';
import { useTrackerStore } from './sources/httpCache';
import { fetchWom, fetchWomGroup } from './sources/wom';

// A fetch whose answers the test hands out by hand; a call still open when its signal aborts rejects as an abort.
interface Call {
  url: string;
  signal: AbortSignal;
  answer(status: number, body?: unknown): void;
}
let calls: Call[] = [];

beforeEach(() => {
  calls = [];
  useTrackerStore(null);
  vi.stubGlobal('localStorage', undefined);
  vi.stubGlobal('fetch', (url: string, init: { signal?: AbortSignal }) =>
    new Promise<Response>((resolve, reject) => {
      init.signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')));
      calls.push({ url, signal: init.signal ?? new AbortController().signal, answer: (status, body = []) => resolve(new Response(JSON.stringify(body), { status })) });
    }),
  );
});
afterEach(() => vi.unstubAllGlobals());

const tick = () => new Promise((r) => setTimeout(r, 0));
const path = (c: Call) => new URL(c.url).pathname.replace(/^\/v2/, '');
const find = (p: RegExp) => calls.find((c) => p.test(path(c)))!;

describe('Wise Old Man player calls', () => {
  it('asks competitions and name changes together with the gains, the rest after them', async () => {
    const out = fetchWom('Zezima', 2026);
    await tick();
    expect(calls.map(path).sort()).toEqual(['/players/Zezima/competitions', '/players/Zezima/gained', '/players/Zezima/names']);
    find(/\/names$/).answer(200, [{ oldName: 'Old', newName: 'Zezima', status: 'approved', resolvedAt: '2026-02-02T00:00:00Z' }]);
    find(/\/gained$/).answer(200, { data: { skills: { overall: { experience: { start: 100, end: 500 } } } } });
    await tick();
    expect(calls.map(path).sort()).toEqual([
      '/players/Zezima/achievements', '/players/Zezima/competitions', '/players/Zezima/gained', '/players/Zezima/names',
      '/players/Zezima/records', '/players/Zezima/snapshots/timeline',
    ]);
    for (const c of calls.slice(3)) c.answer(200);
    find(/\/competitions$/).answer(200);
    const d = await out;
    expect(d.names).toEqual([{ from: 'Old', to: 'Zezima', date: new Date('2026-02-02T00:00:00Z') }]);
  });

  it('drops the early calls when the player is not tracked', async () => {
    const out = fetchWom('Nobody', 2026);
    await tick();
    find(/\/gained$/).answer(404);
    await expect(out).rejects.toThrow(TrackerError);
    await expect(out).rejects.toThrow('not tracking "Nobody"');
    expect(calls.filter((c) => !/\/gained$/.test(path(c))).every((c) => c.signal.aborted)).toBe(true);
    expect(calls).toHaveLength(3);
  });
});

describe('Wise Old Man group calls', () => {
  it('asks all seven at once, then the finished competitions', async () => {
    const out = fetchWomGroup(145, 2026, 'Clan');
    await tick();
    expect(calls).toHaveLength(7);
    for (const c of calls) {
      c.answer(200, /\/competitions$/.test(path(c)) ? [{ id: 9, title: 'Bossing', metric: 'vorkath', startsAt: '2026-03-01T00:00:00Z', endsAt: '2026-03-08T00:00:00Z' }] : []);
    }
    await tick();
    expect(calls).toHaveLength(8);
    expect(path(calls[7]!)).toBe('/competitions/9');
    calls[7]!.answer(200, { participations: [] });
    expect((await out).name).toBe('Clan');
  });

  it('counts its calls, the total growing once the competitions are in', async () => {
    const seen: LoadProgress[] = [];
    const comp = (id: number, day: number) => ({ id, title: `C${id}`, metric: 'vorkath', startsAt: `2026-03-0${day}T00:00:00Z`, endsAt: `2026-03-0${day + 1}T00:00:00Z` });
    const out = fetchWomGroup(146, 2026, 'Clan', undefined, (p) => seen.push(p));
    await tick();
    expect(seen.at(-1)).toMatchObject({ done: 0, total: 7, note: "Reading the members' gains" });
    for (const c of calls) c.answer(200, /\/competitions$/.test(path(c)) ? [comp(1, 1), comp(2, 3)] : []);
    await tick();
    expect(calls).toHaveLength(9);
    expect(seen.at(-1)).toMatchObject({ done: 7, total: 9, note: 'Reading competitions 1 of 2' });
    calls[7]!.answer(200, { participations: [] });
    await tick();
    expect(seen.at(-1)).toMatchObject({ done: 8, total: 9, note: 'Reading competitions 2 of 2' });
    calls[8]!.answer(200, { participations: [] });
    await out;
    expect(seen.at(-1)).toMatchObject({ done: 9, total: 9 });
    for (let i = 1; i < seen.length; i++) {
      expect(seen[i]!.total).toBeGreaterThanOrEqual(seen[i - 1]!.total);
      expect(seen[i]!.done).toBeLessThanOrEqual(seen[i]!.total);
    }
  });

  it('drops the other six when the group does not exist', async () => {
    const out = fetchWomGroup(999, 2026, null);
    await tick();
    calls.find((c) => c.url.includes('metric=overall'))!.answer(404);
    await expect(out).rejects.toThrow('no group 999');
    expect(calls.filter((c) => c.signal.aborted)).toHaveLength(6);
  });
});
