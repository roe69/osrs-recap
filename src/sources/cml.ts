// CrystalMathLabs (crystalmathlabs.com/tracker/api.php): open to browser pages (CORS *), plain-text answers. Its
// `datapoints` type lists one line per check: a unix time, then "xp,rank" per skill in the hiscores' order (Overall
// first, no Sailing). Skills only: CML has no boss or activity data. The format is read from its API page; at the time
// of writing every call answers -3 (its database error), so a live answer is UNVERIFIED and anything else is refused.
import { dailyGains, gain, levelFor, monthlyGains, SKILLS, yearBounds, type SkillGain, type YearData } from '../model';
import { cached, cacheKey, recapTtl } from '../cache';
import { TrackerError } from './common';

const API = 'https://crystalmathlabs.com/tracker/api.php';
const ORDER = ['overall', ...SKILLS.filter((s) => s !== 'sailing')];

const CODES: Record<string, [TrackerError['kind'], string]> = {
  '-1': ['not-found', 'CrystalMathLabs is not tracking this player.'],
  '-2': ['not-found', 'CrystalMathLabs says that is not a valid name.'],
  '-3': ['other', "CrystalMathLabs' database is down right now. Try another tracker."],
  '-4': ['busy', 'CrystalMathLabs is busy right now. Try again in a minute.'],
};

export function cmlProfileUrl(name: string): string {
  return `https://crystalmathlabs.com/tracker/track.php?player=${encodeURIComponent(name)}`;
}

export interface CmlPoint {
  date: Date;
  xp: number[];
}

/** Lines "<unix> <xp,rank> <xp,rank> ..." -> points, oldest first; throws on an error code or a line it cannot read. */
export function parseCml(text: string): CmlPoint[] {
  const body = text.trim();
  const code = CODES[body];
  if (code) throw new TrackerError(code[0], code[1]);
  if (!body) return [];
  return body
    .split(/\r?\n/)
    .map((line) => {
      const [time, ...cols] = line.trim().split(/\s+/);
      const t = Number(time);
      const xp = cols.map((c) => Number(c.split(',')[0]));
      if (!Number.isFinite(t) || xp.length < ORDER.length || xp.some((v) => !Number.isFinite(v))) {
        throw new TrackerError('other', 'CrystalMathLabs answered in a form this page does not read.');
      }
      return { date: new Date(t * 1000), xp };
    })
    .sort((a, b) => a.date.getTime() - b.date.getTime());
}

export function fetchCml(name: string, year: number, signal?: AbortSignal): Promise<YearData> {
  return cached(cacheKey('player', 'cml', name, year), async () => ({ value: await loadCml(name, year, signal), whole: true }), recapTtl(year));
}

async function loadCml(name: string, year: number, signal?: AbortSignal): Promise<YearData> {
  const time = Math.max(1, Math.floor((Date.now() - Date.UTC(year - 1, 11, 1)) / 1000));
  let res: Response;
  try {
    res = await fetch(`${API}?type=datapoints&player=${encodeURIComponent(name)}&time=${time}`, { signal });
  } catch (e) {
    if ((e as Error).name === 'AbortError') throw e;
    throw new TrackerError('blocked', 'CrystalMathLabs could not be reached.');
  }
  if (!res.ok) throw new TrackerError('other', `CrystalMathLabs answered ${res.status}.`);
  return cmlYear(name, year, parseCml(await res.text()));
}

export function cmlYear(name: string, year: number, points: CmlPoint[]): YearData {
  const { start, end } = yearBounds(year);
  const inYear = points.filter((p) => p.date >= start && p.date <= end);
  const before = points.filter((p) => p.date < start);
  const first = before[before.length - 1] ?? inYear[0];
  const last = inYear[inYear.length - 1];
  const skills: Record<string, SkillGain> = {};
  if (first && last) {
    ORDER.forEach((k, i) => {
      const g = gain(first.xp[i] ?? 0, last.xp[i] ?? 0);
      skills[k] = { ...g, startLevel: levelFor(g.start), endLevel: levelFor(g.end) };
    });
    const sum = (pick: 'startLevel' | 'endLevel') => ORDER.slice(1).reduce((t, k) => t + skills[k]![pick], 0);
    Object.assign(skills.overall!, { startLevel: sum('startLevel'), endLevel: sum('endLevel') });
  }
  return {
    name,
    source: 'cml',
    year,
    from: first && first.date >= start ? first.date : null,
    to: last?.date ?? null,
    skills,
    bosses: {},
    activities: {},
    ehp: 0,
    ehb: 0,
    monthly: monthlyGains(year, skills.overall?.start ?? 0, inYear.map((p) => ({ date: p.date, value: p.xp[0] ?? 0 }))),
    daily: dailyGains(year, skills.overall?.start ?? 0, inYear.map((p) => ({ date: p.date, value: p.xp[0] ?? 0 }))),
    rank: null,
    records: null,
    competitions: null,
    names: null,
    checks: inYear.length,
    achievements: null,
  };
}
