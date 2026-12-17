import { describe, expect, it } from 'vitest';
import { BOSSES } from './bosses';
import { dayStats } from './cards';
import { dailyGains, keyOf, levelFor, monthlyGains } from './model';
import { cmlYear, parseCml } from './sources/cml';
import { parseWom } from './sources/wom';

describe('levelFor', () => {
  it('matches the game table', () => {
    expect(levelFor(0)).toBe(1);
    expect(levelFor(82)).toBe(1);
    expect(levelFor(83)).toBe(2);
    expect(levelFor(13_034_430)).toBe(98);
    expect(levelFor(13_034_431)).toBe(99);
    expect(levelFor(200_000_000)).toBe(99);
  });
});

describe('keyOf', () => {
  it('folds tracker names onto one key', () => {
    expect(keyOf("Kree'Arra")).toBe('kreearra');
    expect(keyOf('KreeArra')).toBe('kreearra');
    expect(keyOf('TzKal-Zuk')).toBe('tzkal_zuk');
    expect(keyOf('Chambers of Xeric Challenge Mode')).toBe('chambers_of_xeric_challenge_mode');
    for (const k of Object.keys(BOSSES)) expect(keyOf(k)).toBe(k);
  });
});

describe('monthlyGains', () => {
  it('carries the last total over months with no point', () => {
    const d = (m: number, day = 15) => new Date(Date.UTC(2026, m, day));
    const g = monthlyGains(2026, 1000, [
      { date: d(0), value: 1500 },
      { date: d(2), value: 1700 },
      { date: d(2, 28), value: 2000 },
    ]);
    expect(g).toEqual([500, 0, 500, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
  });
});

describe('CrystalMathLabs', () => {
  it('turns error codes into messages', () => {
    expect(() => parseCml('-3')).toThrow(/database is down/);
    expect(() => parseCml('-1\n')).toThrow(/not tracking/);
    expect(() => parseCml('hello there')).toThrow(/does not read/);
  });
  it('reads datapoints into the year', () => {
    const line = (t: string, overall: number, attack: number) =>
      `${Date.parse(t) / 1000} ${overall},5 ${attack},9 ${Array(22).fill('0,-1').join(' ')}`;
    const pts = parseCml([line('2026-05-01T00:00:00Z', 9000, 8000), line('2025-12-10T00:00:00Z', 1000, 0)].join('\n'));
    const d = cmlYear('x', 2026, pts);
    expect(d.skills.overall!.gained).toBe(8000);
    expect(d.skills.attack!.endLevel).toBe(levelFor(8000));
    expect(d.monthly[4]).toBe(8000);
  });
});

describe('parseWom', () => {
  it('reads gains, kills and the year\'s achievements', () => {
    const d = parseWom(
      'x',
      2026,
      {
        startsAt: '2026-01-02T00:00:00Z',
        endsAt: '2026-12-01T00:00:00Z',
        data: {
          skills: { overall: { experience: { start: 100, end: 600 }, level: { start: 40, end: 45 }, rank: { start: 900, end: 400 } } },
          bosses: { tztok_jad: { kills: { start: -1, end: 7 } } },
          activities: { clue_scrolls_all: { score: { start: 3, end: 9 } } },
          computed: { ehp: { value: { gained: 2 } }, ehb: { value: { gained: 1.5 } } },
        },
      },
      {
        timeline: [
          { date: '2026-01-05T10:00:00Z', value: 300 },
          { date: '2026-01-06T10:00:00Z', value: 600 },
        ],
        achievements: [
          { name: '99 Attack', createdAt: '2026-05-01T00:00:00Z' },
          { name: 'Old', createdAt: '2024-05-01T00:00:00Z' },
        ],
        records: [
          { period: 'day', metric: 'overall', value: 300, updatedAt: '2026-01-06T10:00:00Z' },
          { period: 'week', metric: 'overall', value: 900, updatedAt: '2025-01-06T10:00:00Z' },
        ],
        competitions: [
          { competition: { title: 'SOTW', metric: 'slayer', startsAt: '2026-03-01T00:00:00Z', endsAt: '2026-03-08T00:00:00Z' } },
          { competition: { title: 'Old', metric: 'slayer', startsAt: '2024-03-01T00:00:00Z', endsAt: '2024-03-08T00:00:00Z' } },
        ],
        names: [{ oldName: 'a', newName: 'b', status: 'approved', resolvedAt: '2026-02-02T00:00:00Z' }],
        details: { displayName: 'X' },
      },
    );
    expect(d.name).toBe('X');
    expect(d.skills.overall!.gained).toBe(500);
    expect(d.bosses.tztok_jad!.gained).toBe(7);
    expect(d.activities.clue_scrolls_all!.gained).toBe(6);
    expect(d.achievements!.map((a) => a.name)).toEqual(['99 Attack']);
    expect(d.daily[4]).toBe(200);
    expect(d.daily[5]).toBe(300);
    expect(d.rank).toEqual({ start: 900, end: 400 });
    expect(d.records!.map((r) => r.period)).toEqual(['day']);
    expect(d.competitions!.map((c) => c.title)).toEqual(['SOTW']);
    expect(d.names).toEqual([{ from: 'a', to: 'b', date: new Date('2026-02-02T00:00:00Z') }]);
  });
});

describe('dailyGains', () => {
  it('puts the gain between two checks on the later day', () => {
    const g = dailyGains(2026, 1000, [
      { date: new Date('2026-01-01T05:00:00Z'), value: 1000 },
      { date: new Date('2026-01-03T05:00:00Z'), value: 1500 },
      { date: new Date('2026-12-31T23:00:00Z'), value: 1600 },
    ]);
    expect(g.length).toBe(365);
    expect(g[2]).toBe(500);
    expect(g[364]).toBe(100);
    expect(g.reduce((a, b) => a + b, 0)).toBe(600);
  });
});

describe('dayStats', () => {
  it('counts active days, the longest streak and the best week', () => {
    const d = new Array(365).fill(0);
    [3, 4, 5, 6, 20].forEach((i) => (d[i] = 10));
    d[5] = 50;
    const s = dayStats(d);
    expect(s.active).toBe(5);
    expect(s.streak).toBe(4);
    expect(s.streakFrom).toBe(3);
    expect(s.top).toBe(5);
    expect(s.week).toBe(80);
  });
});
