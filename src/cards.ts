// The recap's cards, built from one YearData: what each says (its stat panel's views) and what its stage plays (the
// scene builder input in ./scenes). A card with nothing to say is left out.
import { ACTIVITIES, BOSSES, SKILL_KIND, SKILL_SLOT, SLOT_GEAR, bossName } from './bosses';
import { dayText, full, hours, MONTHS, short } from './dom';
import { skillName, SKILLS, type YearData } from './model';
import {
  cardRand, outfitFor, sceneFor, sceneMs, seeded, shuffled, SKILL_BOSS_KINDS, type Outfit, type SceneInput,
  type SceneRotation, type SceneSet,
} from './scenes/scenes.js';

export interface Tile {
  label: string;
  value: string;
  note?: string;
}

export type View =
  | {
      kind: 'tiles';
      label?: string;
      items: Tile[];
      /** The summary's one panel: the figures four to a row, `names` side by side under them. */
      grid?: boolean;
      names?: Tile[];
    }
  | { kind: 'row'; label: string; i: number; name: string; value: string; ehb?: string; meta?: string }
  | { kind: 'bars'; label: string; values: number[]; mark: number; fmt: 'xp' }
  | { kind: 'list'; label: string; items: Tile[] }
  | { kind: 'heat'; label: string; year: number; values: number[] };

export interface Card {
  id: string;
  eyebrow: string;
  title: string;
  /** No boss on the stage: the scene alone. */
  empty: boolean;
  /** The boss on stage for a card that is not a list (a decorative fight). */
  boss: string | null;
  /** A boss list: one view per row, the stage fights each row's boss in turn. */
  rows?: { slot: string | null; view: View }[];
  views: View[];
  /** Ms per view (set by timeCards from each view's reading time). */
  viewMs?: number[];
  /** The skilling bosses: the views follow the scene rotation, one per place. */
  rotNav?: boolean;
  /** The scene builder input, less the boss slot (rows and decorative cards add it). */
  scene: SceneInput;
  /** The card's time, ms. */
  ms: number;
}

export interface Recap {
  cards: Card[];
  /** Stage slots on the ring, most played first. */
  ring: string[];
  outfit: Outfit;
  seed: number;
  /** The bosses a fight card can be switched to: the player's own (one per stage slot), else the guests on the ring. */
  bossChoices: { slot: string; name: string }[];
}

// Card time: the time to read its views; a card whose scene is a rotation plays each scene once, so it lasts at least
// the rotation (never over the cap). A single looping scene (a fight, the year's fire) is cut when the reading ends.
const SCENE_HOLD_MAX = 25000;
const SCENE_HOLD_MAX_ID: Record<string, number> = { month: 30000, skillbosses: 40000, xp: 30000 };
const CARD_MIN_MS = 7000;
// Reading a view: a base for its label, then a share per figure or list line.
const READ_BASE_MS = 1500;
const READ_TILE_MS = 1100;
const READ_LINE_MS = 1200;
const READ_MIN_MS = 4000;
/** A list panel shows this many lines (style.css .spotList); the rest scroll inside it and add no reading time. */
export const LIST_ROWS = 4;
const CHART_MS = 7000;
/** A boss list's time on each row (the swap to its boss included). */
export const ROW_MS = 6000;
const TOP_N = 5;
const RING_MAX = 24;
const RING_MIN = 9;
const GUESTS = [
  'vorkath', 'zulrah', 'hydra', 'cerberus', 'graardor', 'kree-arra', 'jad', 'zuk', 'olm', 'verzik', 'duke', 'leviathan',
  'vardorvis', 'whisperer', 'sol', 'araxxor', 'sarachnis', 'hueycoatl', 'yama', 'phosani',
];

/** A card's scene set is a rotation (one scene after another). */
export const isRotation = (s: SceneSet | null): s is SceneRotation => !!s && Array.isArray((s as SceneRotation).rotate);

/** A card-paced rotation (the skilling bosses) plays each scene once and stays on its last. */
export const playedOnce = (r: { set: SceneRotation; i: number }): boolean =>
  !!r.set.cardTimes && r.i % r.set.rotate.length === r.set.rotate.length - 1;

/** The panel view for a rotation's scene: one view per boss kind, a boss with two scenes keeps its view on both. */
export const kindView = (set: SceneRotation, turn: number): number =>
  set.kinds ? new Set(set.kinds.slice(0, turn + 1)).size - 1 : turn;

/** How long one view needs on screen to be read. */
export function readMs(v: View): number {
  if (v.kind === 'tiles') return Math.max(READ_MIN_MS, READ_BASE_MS + READ_TILE_MS * v.items.length);
  if (v.kind === 'list') return Math.max(READ_MIN_MS, READ_BASE_MS + READ_LINE_MS * Math.min(LIST_ROWS, v.items.length));
  if (v.kind === 'row') return ROW_MS;
  return CHART_MS;
}

interface BossRow {
  key: string;
  name: string;
  kills: number;
  ehb: number;
  slot: string | null;
}

/** Fought bosses (not the skilling ones), most efficient hours first, then kills. */
export function bossRows(d: YearData): BossRow[] {
  return Object.entries(d.bosses)
    .filter(([k, g]) => g.gained > 0 && BOSSES[k] && !SKILL_KIND[k])
    .map(([k, g]) => ({ key: k, name: bossName(k), kills: g.gained, ehb: g.ehb, slot: BOSSES[k]!.slot }))
    .sort((a, b) => b.ehb - a.ehb || b.kills - a.kills || a.name.localeCompare(b.name));
}

/** The player's look in every scene: the style of the most played boss, the tier from its kills and the total. */
export function outfitOf(d: YearData): Outfit {
  const rows = bossRows(d);
  const top = rows[0];
  const e = top ? BOSSES[top.key] : undefined;
  return outfitFor({
    style: e?.style,
    topKills: top?.kills ?? 0,
    totalKills: rows.reduce((t, r) => t + r.kills, 0),
    endgame: !!e?.endgame,
    bosses: SLOT_GEAR,
  });
}

/** The stage ring: the player's own bosses (one slot each), then guests up to RING_MIN. */
export function ringOf(d: YearData, seed: number): string[] {
  return ringFrom(bossRows(d).map((r) => r.slot), seed);
}

/** A ring from slots in order (one each, nulls skipped), then guests up to RING_MIN. */
export function ringFrom(slots: (string | null)[], seed: number): string[] {
  const own: string[] = [];
  // Never a skilling boss: nobody fights one (SKILL_SLOT).
  for (const s of slots) if (s && !SKILL_SLOT[s] && !own.includes(s) && own.length < RING_MAX) own.push(s);
  const guests = shuffled(GUESTS.filter((g) => !own.includes(g)), seeded(seed ^ 0x5eed));
  return [...own, ...guests.slice(0, Math.max(0, RING_MIN - own.length))];
}

export const ehbText = (h: number) => (h >= 100 ? full(h) : h >= 10 ? h.toFixed(1) : h.toFixed(2).replace(/0$/, ''));
const DAY_MS = 86400000;
const dateOf = (year: number, day: number) => new Date(Date.UTC(year, 0, 1) + day * DAY_MS);
export const plural = (n: number, one: string, many = `${one}s`) => `${full(n)} ${n === 1 ? one : many}`;

/** A record's metric by name: a skill, boss, activity or efficient hours. */
function metricName(m: string): string {
  if (m === 'ehp') return 'Efficient hours of play';
  if (m === 'ehb') return 'Efficient hours of bossing';
  if (m === 'overall') return 'Overall XP';
  if ((SKILLS as readonly string[]).includes(m)) return `${skillName(m)} XP`;
  if (BOSSES[m]) return `${bossName(m)} kills`;
  return ACTIVITIES[m] ?? m.replace(/_/g, ' ');
}
const PERIOD: Record<string, string> = { five_min: 'five minutes', day: 'a day', week: 'a week', month: 'a month', year: 'a year' };

/** Days with a gain, the longest run of them and the best day, from the per-day series. */
export function dayStats(daily: number[]) {
  let streak = 0;
  let best = 0;
  let bestEnd = -1;
  let active = 0;
  let top = -1;
  daily.forEach((v, i) => {
    if (v > 0) {
      active++;
      streak++;
      if (streak > best) {
        best = streak;
        bestEnd = i;
      }
      if (top < 0 || v > daily[top]!) top = i;
    } else streak = 0;
  });
  let week = 0;
  let weekAt = -1;
  for (let i = 0; i + 7 <= daily.length; i++) {
    const s = daily.slice(i, i + 7).reduce((a, b) => a + b, 0);
    if (s > week) {
      week = s;
      weekAt = i;
    }
  }
  return { active, streak: best, streakFrom: bestEnd - best + 1, top, week, weekAt };
}

export function buildRecap(d: YearData, sourceName: string, seed: number): Recap {
  const cards: Omit<Card, 'ms'>[] = [];
  const rows = bossRows(d);
  const skills = SKILLS.map((k) => ({ key: k, ...d.skills[k]! })).filter((s) => s.gained > 0).sort((a, b) => b.gained - a.gained);
  const xp = d.skills.overall?.gained ?? skills.reduce((t, s) => t + s.gained, 0);
  const kills = rows.reduce((t, r) => t + r.kills, 0);
  const levels = SKILLS.reduce((t, k) => t + Math.max(0, (d.skills[k]?.endLevel ?? 0) - (d.skills[k]?.startLevel ?? 0)), 0);
  const maxed = SKILLS.filter((k) => d.skills[k] && d.skills[k]!.startLevel < 99 && d.skills[k]!.endLevel >= 99);
  const activeMonths = d.monthly.filter((v) => v > 0).length;
  const busiest = d.monthly.indexOf(Math.max(...d.monthly));
  const days = dayStats(d.daily);
  const total = d.skills.overall;
  const checked = d.from && d.to ? `${dayText(d.from)} to ${dayText(d.to)}` : null;

  // The year at a glance: the fire line.
  const rankUp = d.rank ? d.rank.start - d.rank.end : 0;
  cards.push({
    id: 'year',
    eyebrow: `Your ${d.year} recap`,
    title: d.name,
    empty: true,
    boss: null,
    views: [
      {
        kind: 'tiles',
        items: [
          xp > 0 && { label: 'XP gained', value: short(xp) },
          levels > 0 && { label: 'Levels gained', value: full(levels) },
          kills > 0 && { label: 'Boss kills', value: full(kills) },
          d.rank && { label: 'Overall rank', value: full(d.rank.end), note: rankUp > 0 ? `up ${full(rankUp)}` : rankUp < 0 ? `from ${full(d.rank.start)}` : undefined },
          xp <= 0 && kills <= 0 && { label: 'Tracked by', value: sourceName, note: checked ?? undefined },
        ].filter(Boolean) as Tile[],
      },
      ...(d.ehp + d.ehb > 0 || total
        ? [{
            kind: 'tiles',
            label: checked ? `${sourceName}, ${checked}` : sourceName,
            items: [
              d.ehp > 0 && { label: 'Efficient hours, skilling', value: hours(d.ehp) },
              d.ehb > 0 && { label: 'Efficient hours, bossing', value: hours(d.ehb) },
              total && total.endLevel > 0 && { label: 'Total level', value: full(total.endLevel), note: total.startLevel > 0 && total.startLevel < total.endLevel ? `from ${full(total.startLevel)}` : undefined },
              d.checks ? { label: 'Times checked', value: full(d.checks) } : false,
            ].filter(Boolean) as Tile[],
          } as View]
        : []),
    ],
    scene: { id: 'year', empty: true },
  });

  // Daily XP: the calendar, active days, the longest streak and the best day.
  if (days.active >= 5) {
    const top = days.top;
    cards.push({
      id: 'daily',
      eyebrow: 'Daily XP',
      title: `${plural(days.active, 'day')} with XP`,
      empty: false,
      boss: null,
      views: [
        { kind: 'heat', label: 'XP gained each day', year: d.year, values: d.daily },
        {
          kind: 'tiles',
          items: [
            { label: 'Days with XP', value: full(days.active), note: `of ${d.daily.length}` },
            days.streak > 1 && { label: 'Longest streak', value: plural(days.streak, 'day'), note: `from ${dayText(dateOf(d.year, days.streakFrom))}` },
            top >= 0 && { label: 'Best day', value: short(d.daily[top]!), note: dayText(dateOf(d.year, top)) },
            { label: 'Average day', value: short(xp / Math.max(1, days.active)), note: 'on days with XP' },
          ].filter(Boolean) as Tile[],
        },
      ],
      scene: { id: 'top-boss' },
    });
  }

  // Best stretches: the best day, week and month (the tracker's own records where it set them this year).
  if (xp > 0 && activeMonths >= 1) {
    const rec = (period: string) => d.records?.find((r) => r.metric === 'overall' && r.period === period);
    const dayRec = rec('day');
    const weekRec = rec('week');
    const items: Tile[] = [];
    if (dayRec) items.push({ label: 'Best day', value: short(dayRec.value), note: dayText(dayRec.date) });
    else if (days.top >= 0 && days.active >= 5) items.push({ label: 'Best day', value: short(d.daily[days.top]!), note: dayText(dateOf(d.year, days.top)) });
    if (weekRec) items.push({ label: 'Best week', value: short(weekRec.value), note: `to ${dayText(weekRec.date)}` });
    else if (days.weekAt >= 0 && days.active >= 5) items.push({ label: 'Best week', value: short(days.week), note: `from ${dayText(dateOf(d.year, days.weekAt))}` });
    items.push({ label: 'Best month', value: short(d.monthly[busiest]!), note: MONTHS[busiest] });
    if (activeMonths >= 2) items.push({ label: 'Of your year', value: `${Math.round((d.monthly[busiest]! / xp) * 100)}%`, note: `in ${MONTHS[busiest]}` });
    cards.push({
      id: 'best',
      eyebrow: 'Best stretches',
      title: MONTHS[busiest]!,
      empty: true,
      boss: null,
      views: [
        { kind: 'tiles', items },
        ...(activeMonths >= 2 ? [{ kind: 'bars', label: 'XP gained per month', values: d.monthly, mark: busiest, fmt: 'xp' } as View] : []),
      ],
      scene: { id: 'month', empty: true },
    });
  }

  // Skills: five skills in turn, each in its own place.
  if (xp > 0) {
    const topSkills = skills.slice(0, 3);
    const byEhp = skills.filter((s) => (s.ehp ?? 0) > 0).sort((a, b) => b.ehp! - a.ehp!).slice(0, 3);
    cards.push({
      id: 'xp',
      eyebrow: 'Skills',
      title: 'XP gained',
      empty: true,
      boss: null,
      views: [
        {
          kind: 'tiles',
          items: [
            { label: 'This year', value: short(xp), note: plural(skills.length, 'skill') },
            skills[0] && { label: 'Top skill', value: skillName(skills[0].key), note: `${Math.round((skills[0].gained / xp) * 100)}% of your XP` },
            levels > 0 && { label: 'Levels', value: `+${full(levels)}` },
            maxed.length > 0 && { label: maxed.length === 1 ? 'New 99' : 'New 99s', value: maxed.length === 1 ? skillName(maxed[0]!) : full(maxed.length) },
          ].filter(Boolean) as Tile[],
        },
        {
          kind: 'tiles',
          label: 'Most trained',
          items: topSkills.map((s) => ({
            label: skillName(s.key),
            value: short(s.gained),
            note: s.endLevel > s.startLevel ? `level ${s.startLevel} to ${s.endLevel}` : `level ${s.endLevel}`,
          })),
        },
        ...(byEhp.length
          ? [{
              kind: 'tiles',
              label: `${hours(d.ehp)} efficient hours of skilling`,
              items: byEhp.map((s) => ({ label: skillName(s.key), value: `${hours(s.ehp!)} h`, note: `${Math.round((s.ehp! / Math.max(0.01, d.ehp)) * 100)}%` })),
            } as View]
          : []),
        ...(skills.length > topSkills.length
          ? [{ kind: 'list', label: 'Every skill trained', items: skills.map((s) => ({ label: skillName(s.key), value: short(s.gained) })) } as View]
          : []),
      ],
      scene: { id: 'xp', empty: true },
    });
  }

  // Your top bosses: each row's boss fought under its loot ring.
  if (rows.length) {
    const top = rows.slice(0, TOP_N);
    const byEhb = top.some((r) => r.ehb > 0);
    cards.push({
      id: 'top-boss',
      eyebrow: byEhb ? 'By efficient hours' : 'By kills',
      title: 'Your top bosses',
      empty: false,
      boss: null,
      rows: top.map((r, i) => ({
        slot: r.slot,
        view: {
          kind: 'row',
          label: `${plural(kills, 'boss kill')} across ${plural(rows.length, 'boss', 'bosses')}`,
          i,
          name: r.name,
          value: `${full(r.kills)} kc`,
          ...(byEhb ? { ehb: `${ehbText(r.ehb)} EHB` } : {}),
          meta: kills > 0 ? `${Math.round((r.kills / kills) * 100)}% of your boss kills` : undefined,
        },
      })),
      views: [],
      scene: { id: 'top-boss' },
    });
  }

  // Skilling bosses: players at each one in turn, the panel following the stage.
  const skillRows = Object.entries(SKILL_KIND)
    .map(([k, kind]) => ({ k, kind, kills: d.bosses[k]?.gained ?? 0 }))
    .filter((r) => r.kills > 0)
    .sort((a, b) => b.kills - a.kills);
  if (skillRows.length) {
    const listed = skillRows.map((r) => r.kind);
    const kinds = [...listed, ...SKILL_BOSS_KINDS.map(([, k]) => k).filter((k) => !listed.includes(k))];
    const sum = skillRows.reduce((t, r) => t + r.kills, 0);
    const label = plural(sum, 'skilling boss kill');
    cards.push({
      id: 'skillbosses',
      eyebrow: 'Skills',
      title: 'Skilling bosses',
      empty: true,
      boss: null,
      rotNav: true,
      views: kinds.map((kind, i) => {
        const r = skillRows.find((x) => x.kind === kind);
        return r
          ? { kind: 'row', label, i, name: bossName(r.k), value: full(r.kills) }
          : { kind: 'row', label, i, name: kind === 'sepulchre' ? 'Hallowed Sepulchre' : kind.charAt(0).toUpperCase() + kind.slice(1), value: '0', meta: 'not this year' };
      }),
      scene: { id: 'skillbosses', empty: true, kind: kinds.join('+') },
    });
  }

  // Personal bests set this year.
  const recs = (d.records ?? []).filter((r) => r.period !== 'five_min');
  if (recs.length) {
    const overall = ['day', 'week', 'month']
      .map((p) => recs.find((r) => r.metric === 'overall' && r.period === p))
      .filter(Boolean) as typeof recs;
    const rank = (p: string) => ['day', 'week', 'month', 'year'].indexOf(p);
    const others = recs
      .filter((r) => r.metric !== 'overall')
      .sort((a, b) => rank(a.period) - rank(b.period) || b.date.getTime() - a.date.getTime());
    cards.push({
      id: 'records',
      eyebrow: 'Personal bests',
      title: `${plural(recs.length, 'record')} set`,
      empty: false,
      boss: null,
      views: [
        ...(overall.length
          ? [{ kind: 'tiles', label: 'Most XP in', items: overall.map((r) => ({ label: r.period === 'day' ? 'A day' : r.period === 'week' ? 'A week' : 'A month', value: short(r.value), note: dayText(r.date) })) } as View]
          : []),
        ...(others.length
          ? [{ kind: 'list', label: 'Also beaten this year', items: others.map((r) => ({ label: `${metricName(r.metric)} in ${PERIOD[r.period] ?? r.period}`, value: short(r.value) })) } as View]
          : []),
      ],
      scene: { id: 'top-boss' },
    });
  }

  // Clues and minigames.
  const clues = d.activities.clue_scrolls_all?.gained ?? 0;
  const tiers = ['beginner', 'easy', 'medium', 'hard', 'elite', 'master']
    .map((t) => ({ t, n: d.activities[`clue_scrolls_${t}`]?.gained ?? 0 }))
    .filter((x) => x.n > 0);
  const logs = d.activities.collections_logged?.gained ?? 0;
  const others = Object.entries(d.activities)
    .filter(([k, g]) => !k.startsWith('clue_scrolls') && k !== 'collections_logged' && g.gained > 0 && ACTIVITIES[k])
    .sort((a, b) => b[1].gained - a[1].gained);
  if (clues > 0 || others.length || logs > 0) {
    const views: View[] = [];
    if (clues > 0) views.push({ kind: 'tiles', label: plural(clues, 'clue') + ' completed', items: tiers.map((x) => ({ label: x.t, value: full(x.n) })) });
    if (others.length || logs > 0) {
      views.push({
        kind: 'tiles',
        label: 'Minigames and the log',
        items: [
          ...others.slice(0, 4).map(([k, g]) => ({ label: ACTIVITIES[k]!, value: `+${full(g.gained)}` })),
          ...(logs > 0 ? [{ label: 'Collection log', value: `+${full(logs)}`, note: 'new slots' }] : []),
        ],
      });
    }
    if (others.length > 4) views.push({ kind: 'list', label: 'Every minigame', items: others.map(([k, g]) => ({ label: ACTIVITIES[k]!, value: `+${full(g.gained)}` })) });
    cards.push({
      id: 'clues',
      eyebrow: 'Clues and minigames',
      title: clues > 0 ? 'Treasure trails' : 'Out and about',
      empty: false,
      boss: null,
      views,
      scene: { id: 'top-boss' },
    });
  }

  // Milestones (achievements with their dates).
  if (d.achievements && d.achievements.length) {
    const ach = d.achievements;
    cards.push({
      id: 'milestones',
      eyebrow: 'Milestones',
      title: plural(ach.length, 'milestone'),
      empty: false,
      boss: null,
      views: [
        { kind: 'list', label: 'Latest', items: ach.map((a) => ({ label: a.name, value: dayText(a.date) })) },
      ],
      scene: { id: 'top-boss' },
    });
  }

  // Competitions and name changes.
  const comps = d.competitions ?? [];
  const names = d.names ?? [];
  if (comps.length || names.length) {
    cards.push({
      id: 'competitions',
      eyebrow: comps.length ? 'Competitions' : 'Name changes',
      title: comps.length ? plural(comps.length, 'competition') : plural(names.length, 'new name'),
      empty: false,
      boss: null,
      views: [
        ...(comps.length
          ? [{ kind: 'list', label: 'Taken part in', items: comps.map((c) => ({ label: c.title, value: dayText(c.start) })) } as View]
          : []),
        ...(names.length
          ? [{ kind: 'list', label: 'Name changes', items: names.map((n) => ({ label: `${n.from} to ${n.to}`, value: dayText(n.date) })) } as View]
          : []),
      ],
      scene: { id: 'top-boss' },
    });
  }

  // The summary: every empty-stage scene in turn.
  const from = cards.filter((c) => c.empty).map((c) => ({ id: c.scene.id, ...(c.scene.kind ? { kind: c.scene.kind } : {}) }));
  const tiles: Tile[] = [];
  if (xp > 0) tiles.push({ label: 'XP', value: short(xp) });
  if (levels > 0) tiles.push({ label: 'Levels', value: `+${full(levels)}` });
  if (days.active >= 5) tiles.push({ label: 'Days with XP', value: full(days.active) });
  if (d.ehp > 0) tiles.push({ label: 'EHP', value: hours(d.ehp) });
  if (kills > 0) tiles.push({ label: 'Boss kills', value: full(kills) });
  if (clues > 0) tiles.push({ label: 'Clues', value: full(clues) });
  if (d.ehb > 0) tiles.push({ label: 'EHB', value: hours(d.ehb) });
  const named: Tile[] = [];
  if (skills[0]) named.push({ label: 'Top skill', value: skillName(skills[0].key) });
  if (rows[0]) named.push({ label: 'Top boss', value: rows[0].name });
  cards.push({
    id: 'summary',
    eyebrow: `${d.name}, ${d.year}`,
    title: 'That was your year',
    empty: true,
    boss: null,
    views: [{ kind: 'tiles', items: tiles, grid: true, names: named }],
    scene: { id: 'summary', empty: true, from },
  });

  const ring = ringOf(d, seed);
  return { cards: timeCards(cards, ring, seed), ring, outfit: outfitOf(d), seed, bossChoices: bossChoices(rows, ring) };
}

/** The decorative cards' bosses, then each card's time. */
export function timeCards(cards: Omit<Card, 'ms'>[], ring: string[], seed: number): Card[] {
  assignBosses(cards, ring, seed);
  return cards.map((c) => {
    if (c.rows) return { ...c, ms: c.rows.length * ROW_MS };
    const reads = c.viewMs ?? c.views.map(readMs);
    const read = reads.reduce((a, b) => a + b, 0);
    const input: SceneInput = { ...c.scene, ...(c.boss ? { slot: c.boss } : {}) };
    const set = c.id === 'summary' ? null : sceneFor(input, undefined, seed);
    const play = isRotation(set) ? Math.min(SCENE_HOLD_MAX_ID[c.scene.id] ?? SCENE_HOLD_MAX, sceneMs(set)) : 0;
    const ms = c.id === 'summary' ? 30000 : c.rotNav ? play : Math.max(CARD_MIN_MS, read, play);
    // Each view keeps its share of the reading time, stretched over a longer card.
    return { ...c, ms, viewMs: reads.map((r) => (r * ms) / Math.max(1, read)) };
  });
}

export function bossChoices(rows: { slot: string | null; name: string }[], ring: string[]): { slot: string; name: string }[] {
  const out: { slot: string; name: string }[] = [];
  for (const r of rows) if (r.slot && !SKILL_SLOT[r.slot] && !out.some((c) => c.slot === r.slot)) out.push({ slot: r.slot, name: r.name });
  if (out.length) return out;
  for (const slot of ring) {
    const e = Object.values(BOSSES).find((b) => b.slot === slot);
    if (e) out.push({ slot, name: e.name });
  }
  return out.sort((a, b) => a.name.localeCompare(b.name));
}
/**
 * A decorative card's boss (clues, milestones): its own seeded draw from the ring, never the player's #1 while three
 * others are left, never the boss of the card before or after.
 */
function assignBosses(cards: Omit<Card, 'ms'>[], ring: string[], seed: number): void {
  const top = ring[0];
  const others = ring.length - 1 >= 3 ? ring.filter((id) => id !== top) : ring;
  const used = new Map<string, number>();
  cards.forEach((c, i) => {
    if (c.empty || c.rows) return;
    const near = [cards[i - 1], cards[i + 1]].map((n) => n?.boss ?? n?.rows?.[0]?.slot).filter(Boolean);
    const deck = shuffled(others, cardRand(seed, c.id, 'boss'));
    const free = deck.filter((x) => !near.includes(x));
    const from = free.length ? free : deck;
    const least = Math.min(...from.map((x) => used.get(x) ?? 0));
    const id = from.find((x) => (used.get(x) ?? 0) === least) ?? null;
    if (id) used.set(id, (used.get(id) ?? 0) + 1);
    c.boss = id;
  });
}
