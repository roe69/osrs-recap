// Wise Old Man (api.wiseoldman.net, v2): open to browser pages (CORS *), 20 requests a minute per visitor without an
// API key. A player's recap: the year's gains in one call (skills, bosses, activities, EHP / EHB, rank), then only the
// calls a card can use: the overall xp timeline when xp was gained, achievements and personal bests when anything was;
// competitions and name changes go out with the gains call. A group's: its members' overall / EHP / EHB gains (one call each), the newest page
// of its achievements, joins and name changes, its competitions and the top of the latest few finished ones.
import { ALIASES, BOSSES } from '../bosses';
import { cached, cacheKey, recapTtl } from '../cache';
import {
  dailyGains, gain, keyOf, levelFor, monthlyGains, SKILLS, yearBounds, type GroupCompetition, type GroupGain,
  type GroupYear, type SkillGain, type YearData,
} from '../model';
import { bossesOf, coversYear, getJson, num, tally, TrackerError, type OnProgress } from './common';

const API = 'https://api.wiseoldman.net/v2';

type Obj = Record<string, any>;

export function womProfileUrl(name: string): string {
  return `https://wiseoldman.net/players/${encodeURIComponent(name)}`;
}

export function womGroupUrl(id: number): string {
  return `https://wiseoldman.net/groups/${id}`;
}

/** The answers besides the gains; any of them may be missing. */
export interface WomExtra {
  timeline?: Obj[];
  achievements?: Obj[];
  details?: Obj;
  records?: Obj[];
  competitions?: Obj[];
  names?: Obj[];
}

const rangeOf = (year: number) => {
  const { start, end } = yearBounds(year);
  return `startDate=${start.toISOString()}&endDate=${end.toISOString()}`;
};

/** Calls whose failure only drops a card; a failed one marks the answer not whole (so it is not cached). */
function softCalls() {
  let whole = true;
  const soft = <T>(p: Promise<unknown>, empty: T): Promise<T> =>
    p.then((v) => v as T).catch((e) => {
      if ((e as Error).name === 'AbortError') throw e;
      whole = false;
      return empty;
    });
  const list = (p: Promise<unknown>) => soft(p, [] as Obj[]).then((v) => (Array.isArray(v) ? (v as Obj[]) : []));
  return { soft, list, whole: () => whole };
}

const gainedAny = (g: Obj | undefined, field: 'kills' | 'score') =>
  Object.values<Obj>(g ?? {}).some((v) => num(v[field]?.end) > Math.max(0, num(v[field]?.start)));

/**
 * The calls a player's recap makes after its gains, by what the gains show: no xp, no timeline (the daily, best and
 * xp cards need it); nothing gained at all, no achievements or personal bests (both come from gains). Competitions
 * and name changes are asked always (`{}` as gains gives just those). No profile call: the name comes from the name changes.
 */
export function womPlayerCalls(name: string, year: number, gained: Obj): Partial<Record<keyof WomExtra, string>> {
  const player = `${API}/players/${encodeURIComponent(name)}`;
  const d: Obj = gained.data ?? {};
  const xp = num(d.skills?.overall?.experience?.end) > Math.max(0, num(d.skills?.overall?.experience?.start));
  const moved = xp || gainedAny(d.bosses, 'kills') || gainedAny(d.activities, 'score');
  return {
    ...(xp ? { timeline: `${player}/snapshots/timeline?metric=overall&${rangeOf(year)}` } : {}),
    ...(moved ? { achievements: `${player}/achievements`, records: `${player}/records` } : {}),
    competitions: `${player}/competitions`,
    names: `${player}/names`,
  };
}

/**
 * Calls sent out beside a gate call (the one that says the player or group exists): they run on a child of the
 * caller's signal and are aborted, their rejections dropped, when the gate fails.
 */
async function gated<G>(signal: AbortSignal | undefined, gate: () => Promise<G>, start: (sig: AbortSignal) => Promise<unknown>[]): Promise<G> {
  const child = new AbortController();
  if (signal?.aborted) child.abort();
  else signal?.addEventListener('abort', () => child.abort(), { once: true });
  for (const p of start(child.signal)) p.catch(() => {});
  try {
    return await gate();
  } catch (e) {
    child.abort();
    throw e;
  }
}

async function loadWom(name: string, year: number, signal?: AbortSignal, onProgress?: OnProgress): Promise<{ value: YearData; whole: boolean }> {
  // Competitions and name changes are asked whatever the gains show: they go out with the gains call.
  const s = softCalls();
  const always = womPlayerCalls(name, year, {});
  const started: Partial<Record<keyof WomExtra, Promise<Obj[]>>> = {};
  const t = tally(onProgress);
  t.expect(1 + Object.keys(always).length, "Reading the year's gains");
  const gained = await gated(
    signal,
    async () => {
      try {
        return (await t.get(`${API}/players/${encodeURIComponent(name)}/gained?${rangeOf(year)}`, signal)) as Obj;
      } catch (e) {
        if (e instanceof TrackerError && e.kind === 'not-found') throw new TrackerError('not-found', `Wise Old Man is not tracking "${name}".`);
        throw e;
      }
    },
    (sig) => (Object.keys(always) as (keyof WomExtra)[]).map((k) => (started[k] = s.list(t.get(always[k]!, sig)))),
  );
  const calls = womPlayerCalls(name, year, gained);
  const keys = Object.keys(calls) as (keyof WomExtra)[];
  t.expect(keys.filter((k) => !started[k]).length, 'Reading achievements and records');
  const answers = await Promise.all(keys.map((k) => started[k] ?? s.list(t.get(calls[k]!, signal))));
  const extra: WomExtra = {};
  keys.forEach((k, i) => ((extra as Record<string, Obj[]>)[k] = answers[i]!));
  return { value: parseWom(name, year, gained, extra), whole: s.whole() };
}

export function fetchWom(name: string, year: number, signal?: AbortSignal, onProgress?: OnProgress): Promise<YearData> {
  return cached(cacheKey('player', 'wom', name, year), () => loadWom(name, year, signal, onProgress), recapTtl(year));
}

const inYear = (d: Date, year: number) => !Number.isNaN(d.getTime()) && d.getUTCFullYear() === year;

/** The player's own spelling: the profile's where it was asked, else the newest approved name change to that name. */
function displayName(name: string, x: WomExtra): string {
  if (typeof x.details?.displayName === 'string') return x.details.displayName;
  const lower = name.toLowerCase();
  const hit = (x.names ?? [])
    .filter((n) => (n.status === 'approved' || n.resolvedAt) && String(n.newName ?? '').toLowerCase() === lower)
    .sort((a, b) => Date.parse(b.resolvedAt ?? b.createdAt) - Date.parse(a.resolvedAt ?? a.createdAt))[0];
  return hit ? String(hit.newName) : name;
}

export function parseWom(name: string, year: number, gained: Obj, x: WomExtra = {}): YearData {
  const d: Obj = gained.data ?? {};
  const skills: Record<string, SkillGain> = {};
  for (const k of ['overall', ...SKILLS]) {
    const s: Obj | undefined = d.skills?.[k];
    if (!s) continue;
    const g = gain(num(s.experience?.start), num(s.experience?.end));
    const startLevel = k === 'overall' ? num(s.level?.start) : levelFor(g.start);
    const endLevel = k === 'overall' ? num(s.level?.end) : levelFor(g.end);
    skills[k] = { ...g, startLevel, endLevel, ehp: num(s.ehp?.gained) };
  }
  const bosses: YearData['bosses'] = {};
  for (const [k, v] of Object.entries<Obj>(d.bosses ?? {})) {
    const key = ALIASES[keyOf(k)] ?? keyOf(k);
    bosses[key] = { ...gain(num(v.kills?.start), num(v.kills?.end)), ehb: num(v.ehb?.gained) };
  }
  const activities: YearData['activities'] = {};
  for (const [k, v] of Object.entries<Obj>(d.activities ?? {})) {
    const key = ALIASES[keyOf(k)] ?? keyOf(k);
    activities[key] = gain(num(v.score?.start), num(v.score?.end));
  }
  const base = skills.overall?.start ?? 0;
  const points = (x.timeline ?? []).map((p) => ({ date: new Date(p.date), value: num(p.value) }));
  const from = gained.startsAt ? new Date(gained.startsAt) : null;
  const to = gained.endsAt ? new Date(gained.endsAt) : null;
  const ach = (x.achievements ?? [])
    .map((a) => ({ name: String(a.name ?? ''), date: new Date(a.createdAt) }))
    .filter((a) => a.name && inYear(a.date, year))
    .sort((a, b) => b.date.getTime() - a.date.getTime());
  const rank = d.skills?.overall?.rank;
  const records = (x.records ?? [])
    .map((r) => ({ period: String(r.period), metric: String(r.metric), value: num(r.value), date: new Date(r.updatedAt) }))
    .filter((r) => r.value > 0 && inYear(r.date, year));
  const competitions = (x.competitions ?? [])
    .map((c) => c.competition ?? {})
    .map((c: Obj) => ({ title: String(c.title ?? ''), metric: String(c.metric ?? ''), start: new Date(c.startsAt), end: new Date(c.endsAt) }))
    .filter((c) => c.title && c.start.getTime() <= Date.now() && (inYear(c.start, year) || inYear(c.end, year)))
    .sort((a, b) => b.end.getTime() - a.end.getTime());
  const names = (x.names ?? [])
    .filter((n) => n.status === 'approved' || n.resolvedAt)
    .map((n) => ({ from: String(n.oldName ?? ''), to: String(n.newName ?? ''), date: new Date(n.resolvedAt ?? n.createdAt) }))
    .filter((n) => n.from && n.to && inYear(n.date, year));
  return {
    name: displayName(name, x),
    source: 'wom',
    year,
    from: from && from.getUTCFullYear() === year ? from : null,
    to: to && to.getUTCFullYear() === year ? to : null,
    skills,
    bosses,
    activities,
    ehp: num(d.computed?.ehp?.value?.gained),
    ehb: num(d.computed?.ehb?.value?.gained),
    monthly: monthlyGains(year, base, points),
    daily: dailyGains(year, base, points),
    rank: rank && num(rank.start) > 0 && num(rank.end) > 0 ? { start: num(rank.start), end: num(rank.end) } : null,
    records,
    competitions,
    names,
    checks: points.length,
    achievements: ach,
  };
}

// ---- groups -------------------------------------------------------------------------------------------------------

/** Newest-first pages are asked at this size (the API's most). */
export const PAGE = 50;
/** The latest finished competitions of the year whose table is asked for its top (one call each). */
export const WINNERS = 3;
const TOP = 5;

export interface WomGroupHit {
  id: number;
  name: string;
  members: number;
}

/** Groups by name, the closest first (one call; the form asks it only when a name, not an id, is given). */
export async function searchWomGroups(query: string, signal?: AbortSignal): Promise<WomGroupHit[]> {
  return cached(cacheKey('groups', 'wom', query), async () => {
    const raw = await getJson(`${API}/groups?name=${encodeURIComponent(query)}&limit=10`, signal);
    return { value: parseGroupHits(raw, query), whole: true };
  });
}

export function parseGroupHits(raw: unknown, query: string): WomGroupHit[] {
  const q = query.trim().toLowerCase();
  return (Array.isArray(raw) ? (raw as Obj[]) : [])
    .map((g) => ({ id: num(g.id), name: String(g.name ?? '').trim(), members: num(g.memberCount) }))
    .filter((g) => g.id > 0 && g.name)
    .sort((a, b) => Number(b.name.toLowerCase() === q) - Number(a.name.toLowerCase() === q) || b.members - a.members);
}

/** The group calls, all at once (the overall gains also says whether the group exists; without it the rest are dropped). */
export function womGroupCalls(id: number, year: number) {
  const base = `${API}/groups/${id}`;
  const range = rangeOf(year);
  return {
    xp: `${base}/gained?metric=overall&${range}`,
    ehp: `${base}/gained?metric=ehp&${range}`,
    ehb: `${base}/gained?metric=ehb&${range}`,
    achievements: `${base}/achievements?limit=${PAGE}`,
    competitions: `${base}/competitions`,
    names: `${base}/name-changes?limit=${PAGE}`,
    activity: `${base}/activity?limit=${PAGE}`,
  };
}

/** The year's finished competitions whose top is asked: the latest WINNERS of them. */
export function winnersToAsk(comps: Obj[], year: number, now = Date.now()): number[] {
  return comps
    .filter((c) => inYear(new Date(c.endsAt), year) && Date.parse(c.endsAt) <= now && num(c.id) > 0)
    .sort((a, b) => Date.parse(b.endsAt) - Date.parse(a.endsAt))
    .slice(0, WINNERS)
    .map((c) => num(c.id));
}

export interface WomGroupRaw {
  xp: Obj[];
  ehp?: Obj[];
  ehb?: Obj[];
  achievements?: Obj[];
  competitions?: Obj[];
  names?: Obj[];
  activity?: Obj[];
  /** Competition id -> its details (participations). */
  tables?: Record<number, Obj>;
  details?: Obj;
}

async function loadWomGroup(id: number, year: number, known: string | null, signal?: AbortSignal, onProgress?: OnProgress): Promise<{ value: GroupYear; whole: boolean }> {
  const calls = womGroupCalls(id, year);
  // None of the others needs the overall gains: they go out with it.
  const s = softCalls();
  const t = tally(onProgress);
  const others = [calls.ehp, calls.ehb, calls.achievements, calls.competitions, calls.names, calls.activity];
  t.expect(1 + others.length, "Reading the members' gains");
  let rest: Promise<Obj[]>[] = [];
  const xp = await gated(
    signal,
    async () => {
      try {
        return (await t.get(calls.xp, signal)) as Obj[];
      } catch (e) {
        if (e instanceof TrackerError && e.kind === 'not-found') throw new TrackerError('not-found', `Wise Old Man has no group ${id}.`);
        throw e;
      }
    },
    (sig) => (rest = others.map((u) => s.list(t.get(u, sig)))),
  );
  const [ehp, ehb, achievements, competitions, names, activity] = await Promise.all(rest);
  const ids = winnersToAsk(competitions!, year);
  const name = known ?? competitions!.find((c) => c.groupId === id && c.group?.name)?.group?.name;
  let read = 0;
  if (ids.length) t.expect(ids.length + (name ? 0 : 1), () => `Reading competitions ${Math.min(read + 1, ids.length)} of ${ids.length}`);
  else if (!name) t.expect(1, "Reading the group's details");
  const [tables, details] = await Promise.all([
    Promise.all(ids.map((cid) => s.soft<Obj | null>(t.get(`${API}/competitions/${cid}`, signal, () => read++), null))),
    // The group's name when nothing else gave it (an id typed in, no competitions): the one heavy call.
    name ? Promise.resolve(undefined) : s.soft<Obj | undefined>(t.get(`${API}/groups/${id}`, signal), undefined),
  ]);
  const byId: Record<number, Obj> = {};
  ids.forEach((cid, i) => tables[i] && (byId[cid] = tables[i]!));
  const raw: WomGroupRaw = { xp: Array.isArray(xp) ? xp : [], ehp, ehb, achievements, competitions, names, activity, tables: byId, details };
  return { value: parseWomGroup(id, name ?? details?.name ?? `Group ${id}`, year, raw), whole: s.whole() };
}

export function fetchWomGroup(id: number, year: number, known: string | null, signal?: AbortSignal, onProgress?: OnProgress): Promise<GroupYear> {
  return cached(cacheKey('group', 'wom', id, year), () => loadWomGroup(id, year, known, signal, onProgress), recapTtl(year));
}

function groupGain(rows: Obj[] | undefined): GroupGain | null {
  if (!rows?.length) return null;
  const all = rows
    .map((r) => ({ name: String(r.player?.displayName ?? r.player?.username ?? ''), value: Math.max(0, num(r.data?.gained)) }))
    .filter((r) => r.name);
  const total = all.reduce((t, r) => t + r.value, 0);
  if (total <= 0) return null;
  const top = all.filter((r) => r.value > 0).sort((a, b) => b.value - a.value).slice(0, TOP);
  return { total, active: all.filter((r) => r.value > 0).length, top };
}

/** A finished competition's top: its first player, or for a team competition the team with the most gained. */
export function tableTop(t: Obj | undefined): GroupCompetition['top'] {
  const ps: Obj[] = Array.isArray(t?.participations) ? t!.participations : [];
  if (!ps.length) return undefined;
  if (t!.type === 'team') {
    const teams = new Map<string, number>();
    for (const p of ps) if (p.teamName) teams.set(p.teamName, (teams.get(p.teamName) ?? 0) + num(p.progress?.gained));
    const best = [...teams].sort((a, b) => b[1] - a[1])[0];
    return best && best[1] > 0 ? { name: best[0], value: best[1], team: true } : undefined;
  }
  const best = [...ps].sort((a, b) => num(b.progress?.gained) - num(a.progress?.gained))[0]!;
  const value = num(best.progress?.gained);
  const name = String(best.player?.displayName ?? '');
  return name && value > 0 ? { name, value } : undefined;
}

export function parseWomGroup(id: number, name: string, year: number, r: WomGroupRaw, now = Date.now()): GroupYear {
  const types: Record<string, number> = {};
  let maxed = 0;
  for (const m of r.xp) {
    const t = String(m.player?.type ?? 'unknown');
    types[t] = (types[t] ?? 0) + 1;
    if (num(m.player?.exp) > 0 && m.player?.ttm === 0) maxed++;
  }
  const ach = (r.achievements ?? []).map((a) => ({ who: String(a.player?.displayName ?? ''), what: String(a.name ?? ''), date: new Date(a.createdAt) }));
  const names = (r.names ?? [])
    .filter((n) => n.status === 'approved')
    .map((n) => ({ from: String(n.oldName ?? ''), to: String(n.newName ?? ''), date: new Date(n.resolvedAt ?? n.createdAt) }));
  const act = (r.activity ?? []).map((a) => ({ type: String(a.type), name: String(a.player?.displayName ?? ''), date: new Date(a.createdAt) }));
  const comps = (r.competitions ?? [])
    .map((c) => ({
      id: num(c.id),
      title: String(c.title ?? ''),
      metric: String(c.metric ?? ''),
      metrics: Array.isArray(c.metrics) && c.metrics.length ? c.metrics.map((m: Obj) => String(m.metric)) : [String(c.metric ?? '')],
      start: new Date(c.startsAt),
      end: new Date(c.endsAt),
      participants: num(c.participantCount),
    }))
    .filter((c) => c.title && c.start.getTime() <= now && (inYear(c.start, year) || inYear(c.end, year)))
    .sort((a, b) => b.end.getTime() - a.end.getTime());
  const actAll = coversYear(act.map((a) => a.date), PAGE, year);
  const actYear = act.filter((a) => inYear(a.date, year));
  return {
    id,
    name,
    source: 'wom',
    year,
    members: r.xp.length,
    types,
    maxed,
    xp: groupGain(r.xp),
    ehp: groupGain(r.ehp),
    ehb: groupGain(r.ehb),
    achievements: r.achievements ? { items: ach.filter((a) => a.who && a.what && inYear(a.date, year)), all: coversYear(ach.map((a) => a.date), PAGE, year) } : null,
    competitions: comps.map(({ id: cid, metrics: _m, ...c }) => ({ ...c, top: tableTop(r.tables?.[cid]) })),
    joined: r.activity ? { items: actYear.filter((a) => a.type === 'joined' && a.name).map((a) => ({ name: a.name, date: a.date })), all: actAll } : null,
    left: r.activity ? actYear.filter((a) => a.type === 'left').length : null,
    names: r.names ? { items: names.filter((n) => n.from && n.to && inYear(n.date, year)), all: coversYear((r.names ?? []).map((n) => new Date(n.resolvedAt ?? n.createdAt)), PAGE, year) } : null,
    bosses: bossesOf(comps.map((c) => c.metrics)),
  };
}
