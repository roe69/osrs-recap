// The recap's one data shape, filled by any tracker source (src/sources/*).

export interface Gain {
  start: number;
  end: number;
  gained: number;
}

export interface SkillGain extends Gain {
  startLevel: number;
  endLevel: number;
  /** Efficient hours of play gained in this skill, where the tracker says (Wise Old Man). */
  ehp?: number;
}

export interface BossGain extends Gain {
  /** Efficient hours of bossing gained on this boss, where the tracker says (Wise Old Man). */
  ehb: number;
}

export interface Achievement {
  name: string;
  date: Date;
}

/** A personal best the tracker recorded during the year: the most gained of a metric in one period. */
export interface RecordSet {
  period: 'five_min' | 'day' | 'week' | 'month' | 'year' | string;
  metric: string;
  value: number;
  date: Date;
}

export interface Competition {
  title: string;
  /** What it was decided on ("Slayer", "Combined EHB"). */
  metric: string;
  start: Date;
  end: Date;
}

export interface NameChange {
  from: string;
  to: string;
  date: Date;
}

export interface YearData {
  /** The name as the tracker spells it. */
  name: string;
  source: SourceId;
  year: number;
  /** First and last data point inside the year that the gains are taken between. */
  from: Date | null;
  to: Date | null;
  skills: Record<string, SkillGain>;
  /** Boss kill counts by canonical key (bosses.ts). */
  bosses: Record<string, BossGain>;
  /** Clues, minigames and other activity scores by canonical key (bosses.ts ACTIVITIES). */
  activities: Record<string, Gain>;
  ehp: number;
  ehb: number;
  /** Overall xp gained per calendar month (12 entries). */
  monthly: number[];
  /** Overall xp gained per day of the year (index 0 = 1 January): the gain between two checks lands on the later one's day. */
  daily: number[];
  /** Overall rank at the year's first and last check (lower is better), where the tracker has it. */
  rank: { start: number; end: number } | null;
  /** Personal bests set during the year (Wise Old Man). */
  records: RecordSet[] | null;
  /** Competitions taken part in during the year. */
  competitions: Competition[] | null;
  /** Name changes during the year (Wise Old Man). */
  names: NameChange[] | null;
  /** How many times the tracker checked the player during the year. */
  checks?: number;
  /** Achievements earned in the year (Wise Old Man only). */
  achievements: Achievement[] | null;
}

export type SourceId = 'wom' | 'cml';

/** A member and how much of one metric they gained in the year. */
export interface Gainer {
  name: string;
  value: number;
}

/** A metric gained by a whole group in the year: the sum, how many members gained any, every one who gained, most first. */
export interface GroupGain {
  total: number;
  active: number;
  top: Gainer[];
}

/**
 * A page of the newest entries of something a group does (achievements, joins, name changes): the year's entries in
 * it, and whether the page reached back past the year's start (`all`; else they are only the latest).
 */
export interface YearPage<T> {
  items: T[];
  all: boolean;
}

export interface GroupAchievement {
  who: string;
  what: string;
  date: Date;
}

export interface GroupCompetition {
  title: string;
  metric: string;
  start: Date;
  end: Date;
  participants: number;
  /** The top of its table, where it was asked (the latest few finished ones): a player, or a team. */
  top?: { name: string; value: number; team?: boolean };
}

export interface GroupYear {
  id: number;
  name: string;
  source: SourceId;
  year: number;
  members: number;
  /** Members by account type (regular, ironman, hardcore, ultimate, group ironman...). */
  types: Record<string, number>;
  /** Members on max total level, where the tracker says. */
  maxed: number | null;
  /** The year's gains; null where none are known (the call failed or nobody gained). */
  xp: GroupGain | null;
  ehp: GroupGain | null;
  ehb: GroupGain | null;
  achievements: YearPage<GroupAchievement> | null;
  competitions: GroupCompetition[] | null;
  joined: YearPage<{ name: string; date: Date }> | null;
  left: number | null;
  names: YearPage<NameChange> | null;
  /** Boss keys the group held competitions on this year, most often first. */
  bosses: string[];
}

export const SKILLS = [
  'attack', 'defence', 'strength', 'hitpoints', 'ranged', 'prayer', 'magic', 'cooking', 'woodcutting', 'fletching',
  'fishing', 'firemaking', 'crafting', 'smithing', 'mining', 'herblore', 'agility', 'thieving', 'slayer', 'farming',
  'runecrafting', 'hunter', 'construction', 'sailing',
] as const;

export function skillName(key: string): string {
  return key === 'overall' ? 'Overall' : key.charAt(0).toUpperCase() + key.slice(1);
}

// XP at each level (index = level), the game's formula.
const XP_AT: number[] = (() => {
  const t = [0, 0];
  let pts = 0;
  for (let lvl = 1; lvl < 99; lvl++) {
    pts += Math.floor(lvl + 300 * Math.pow(2, lvl / 7));
    t.push(Math.floor(pts / 4));
  }
  return t;
})();

/** Level 1..99 for an xp total. */
export function levelFor(xp: number): number {
  let lvl = 1;
  while (lvl < 99 && xp >= (XP_AT[lvl + 1] ?? Infinity)) lvl++;
  return lvl;
}

export function gain(start: number, end: number): Gain {
  const s = Math.max(0, start);
  const e = Math.max(0, end);
  return { start: s, end: e, gained: Math.max(0, e - s) };
}

// Apostrophes, straight and typographic (U+2019), are dropped from metric names.
const APOSTROPHES = new RegExp(`['${String.fromCharCode(0x2019)}]`, 'g');

/** Canonical key for a tracker's metric name ("Kree'Arra", "TzKal-Zuk", "the_hueycoatl"). */
export function keyOf(name: string): string {
  return name
    .toLowerCase()
    .replace(APOSTROPHES, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

/**
 * Per-month gains from a sparse series of (date, total) points: each month's gain is the last total at or before its
 * end minus the last total before its start, carried forward over months with no point. `base` is the total at the
 * year's start (or the first point).
 */
export function monthlyGains(year: number, base: number, points: { date: Date; value: number }[]): number[] {
  const sorted = points.filter((p) => p.value > 0).sort((a, b) => a.date.getTime() - b.date.getTime());
  const out: number[] = [];
  let prev = base;
  let i = 0;
  let last = base;
  for (let m = 0; m < 12; m++) {
    const end = Date.UTC(year, m + 1, 1);
    while (i < sorted.length && sorted[i]!.date.getTime() < end) {
      last = Math.max(last, sorted[i]!.value);
      i++;
    }
    out.push(Math.max(0, last - prev));
    prev = last;
  }
  return out;
}

/** Days in a year. */
export function daysIn(year: number): number {
  return (Date.UTC(year + 1, 0, 1) - Date.UTC(year, 0, 1)) / 86400000;
}

/** Day of the year, 0 = 1 January (UTC). */
export function dayOfYear(d: Date): number {
  return Math.floor((d.getTime() - Date.UTC(d.getUTCFullYear(), 0, 1)) / 86400000);
}

/**
 * Per-day gains from a series of (date, total) points: the gain between two checks lands on the later check's day
 * (a tracker that checks once a week puts the whole week on that day). `base` is the total at the year's start.
 */
export function dailyGains(year: number, base: number, points: { date: Date; value: number }[]): number[] {
  const out = new Array<number>(daysIn(year)).fill(0);
  const sorted = points
    .filter((p) => p.value > 0 && p.date.getUTCFullYear() === year)
    .sort((a, b) => a.date.getTime() - b.date.getTime());
  let prev = base > 0 ? base : (sorted[0]?.value ?? 0);
  for (const p of sorted) {
    if (p.value > prev) out[dayOfYear(p.date)]! += p.value - prev;
    prev = Math.max(prev, p.value);
  }
  return out;
}

export function yearBounds(year: number): { start: Date; end: Date } {
  return { start: new Date(Date.UTC(year, 0, 1)), end: new Date(Date.UTC(year + 1, 0, 1) - 1) };
}
