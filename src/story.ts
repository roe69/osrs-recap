// The recap's story: one card at a time over the stage, each card's stat panel stepping through its views while its
// scene plays. The card's clock stands still while the stage is loading a swap (sim:loading) or the reader holds it.
import { isRotation, ROW_MS, type Card, type Recap, type Tile, type View } from './cards';
import { full, h, MONTHS, short } from './dom';
import { dropdown } from './dropdown';
import { hideTip, tips } from './tip';
import { sceneName } from './sceneNames';
import { SKILL_SLOT } from './bosses';
import { sceneFor, seeded, shuffled, type SceneInput, type SceneRotation } from './scenes/scenes.js';
import type { Stage } from './stage';

const TICK_MS = 100;
const COUNT_DELAY_MS = 150;
const COUNT_MS = 900;

const svg = (d: string) => {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 16 16');
  s.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  p.setAttribute('d', d);
  s.append(p);
  return s;
};
const ICON = {
  prev: () => svg('M10.5 2.5 5 8l5.5 5.5 1.2-1.2L7.4 8l4.3-4.3z'),
  next: () => svg('M5.5 2.5 11 8l-5.5 5.5-1.2-1.2L8.6 8 4.3 3.7z'),
  pause: () => svg('M4 3h3v10H4zm5 0h3v10H9z'),
  play: () => svg('M4.5 2.8v10.4L13 8z'),
  grid: () => svg('M2 2h5v5H2zm7 0h5v5H9zM2 9h5v5H2zm7 0h5v5H9z'),
  replay: () => svg('M8 3a5 5 0 1 0 4.9 6h-1.6A3.5 3.5 0 1 1 8 4.5c1 0 1.8.4 2.5 1L8.5 7.5H13V3l-1.4 1.4A5 5 0 0 0 8 3z'),
  plus: () => svg('M7.25 2.5h1.5v4.75h4.75v1.5H8.75v4.75h-1.5V8.75H2.5v-1.5h4.75z'),
};

/** "12,345" / "1.2M": counts the number up to its value; the final text stays laid out under it. */
function countUp(el: HTMLElement, text: string, delay = COUNT_DELAY_MS): void {
  el.textContent = text;
  const m = /^(\D*?)(\d[\d,]*(?:\.\d+)?)(.*)$/.exec(text);
  if (!m || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const [, pre, num, post] = m as unknown as [string, string, string, string];
  const target = Number(num.replace(/,/g, ''));
  const dp = num.includes('.') ? num.split('.')[1]!.length : 0;
  const commas = num.includes(',');
  const fmt = (v: number) => {
    const s = v.toFixed(dp);
    return commas ? Number(s).toLocaleString('en-US', { minimumFractionDigits: dp, maximumFractionDigits: dp }) : s;
  };
  const shown = h('span', 'countShown', pre + fmt(0) + post);
  const ghost = h('span', 'countGhost', text);
  el.replaceChildren(ghost, shown);
  const t0 = performance.now() + delay;
  const step = (now: number) => {
    if (!el.isConnected) return;
    const p = Math.min(1, Math.max(0, (now - t0) / COUNT_MS));
    const e = 1 - Math.pow(1 - p, 3);
    shown.textContent = pre + fmt(target * e) + post;
    if (p < 1) requestAnimationFrame(step);
    else el.textContent = text;
  };
  requestAnimationFrame(step);
}

/** "1.2M": at most four characters, so a value fits over its narrow bar. */
const tiny = (n: number) => {
  const one = (x: number) => String(Math.round(x * 10) / 10);
  return n >= 1e9 ? `${one(n / 1e9)}B` : n >= 1e6 ? `${one(n / 1e6)}M` : n >= 1e3 ? `${Math.round(n / 1e3)}K` : String(Math.round(n));
};

function monthBars(v: Extract<View, { kind: 'bars' }>): HTMLElement {
  const max = Math.max(1, ...v.values);
  const total = v.values.reduce((a, b) => a + b, 0);
  // Every month's value is printed over its bar (a chart never needs a hover); the busiest in gold.
  const months = v.values.map((x, m) =>
    h(
      'div',
      { class: m === v.mark && x > 0 ? 'month monthBusiest' : 'month' },
      h('span', 'monthValue', x > 0 ? tiny(x) : ''),
      h('div', 'monthTrack', h('div', { class: 'monthBar', style: `height:${x > 0 ? Math.max(3, (x / max) * 100).toFixed(1) : 0}%` })),
      h('span', 'monthLabel', h('span', 'mLong', MONTHS[m]!.slice(0, 3)), h('span', 'mShort', MONTHS[m]!.charAt(0))),
    ),
  );
  const chart = h('div', { class: 'months', role: 'img', 'aria-label': v.label }, months);
  tips(chart, months, (m) => {
    const x = v.values[m] ?? 0;
    return {
      head: MONTHS[m]!,
      lines: x > 0 ? [`${full(x)} XP`, total > 0 ? `${x / total < 0.01 ? 'Under 1' : Math.round((x / total) * 100)}% of the year` : '', m === v.mark ? 'Your busiest month' : ''].filter(Boolean) : ['No XP seen'],
    };
  });
  return chart;
}

const SVG = 'http://www.w3.org/2000/svg';
const rect = (x: number, y: number, cls: string, opacity?: number) => {
  const r = document.createElementNS(SVG, 'rect');
  r.setAttribute('x', String(x));
  r.setAttribute('y', String(y));
  r.setAttribute('width', '6');
  r.setAttribute('height', '6');
  r.setAttribute('rx', '1');
  r.setAttribute('class', cls);
  if (opacity !== undefined) r.setAttribute('opacity', opacity.toFixed(2));
  return r;
};

/** The year as a calendar: a row per month, a cell per day, brighter for more XP. */
function heatmap(v: Extract<View, { kind: 'heat' }>): HTMLElement {
  const max = Math.max(1, ...v.values);
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', '0 0 216 83');
  svg.setAttribute('class', 'heatSvg');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', v.label);
  let top = -1;
  // Each cell's month, day and day of the year, in drawing order (the tips walk them).
  const cells: { m: number; day: number; i: number; el: SVGRectElement }[] = [];
  for (let m = 0; m < 12; m++) {
    for (let day = 1; day <= 31; day++) {
      const date = Date.UTC(v.year, m, day);
      if (new Date(date).getUTCMonth() !== m) continue;
      const i = Math.round((date - Date.UTC(v.year, 0, 1)) / 86400000);
      const x = v.values[i] ?? 0;
      if (x > 0 && (top < 0 || x > v.values[top]!)) top = i;
      const cell = x > 0 ? rect((day - 1) * 7, m * 7, 'heatOn', 0.25 + 0.75 * (x / max)) : rect((day - 1) * 7, m * 7, 'heatOff');
      cells.push({ m, day, i, el: cell });
      svg.append(cell);
    }
  }
  const total = v.values.reduce((a, b) => a + b, 0);
  tips(
    svg,
    cells.map((c) => c.el),
    (k) => {
      const c = cells[k]!;
      const x = v.values[c.i] ?? 0;
      return {
        head: `${c.day} ${MONTHS[c.m]}`,
        lines: x > 0 ? [`${full(x)} XP`, total > 0 && x / total >= 0.001 ? `${((x / total) * 100).toFixed(1)}% of the year` : '', c.i === top ? 'Your best day' : ''].filter(Boolean) : ['No XP seen'],
      };
    },
    // Left / right a day, up / down the same day of the month before or after (or its last day).
    (key, k) => {
      const c = cells[k]!;
      if (key === 'ArrowLeft') return k - 1;
      if (key === 'ArrowRight') return k + 1;
      if (key === 'Home') return 0;
      if (key === 'End') return cells.length - 1;
      const m = key === 'ArrowUp' ? c.m - 1 : key === 'ArrowDown' ? c.m + 1 : -2;
      if (m < 0 || m > 11) return m === -2 ? undefined : k;
      let best = -1;
      cells.forEach((x, j) => x.m === m && x.day <= c.day && (best = j));
      return best;
    },
  );
  const keySvg = document.createElementNS(SVG, 'svg');
  keySvg.setAttribute('viewBox', '0 0 34 6');
  keySvg.setAttribute('class', 'heatKeySvg');
  keySvg.append(rect(0, 0, 'heatOff'), ...[0.25, 0.5, 0.75, 1].map((o, k) => rect(7 * (k + 1), 0, 'heatOn', o)));
  const peak = top >= 0 ? new Date(Date.UTC(v.year, 0, 1) + top * 86400000) : null;
  return h(
    'div',
    'heat',
    h('div', 'heatMonths', MONTHS.map((n) => h('span', null, n.slice(0, 3)))),
    h(
      'div',
      'heatGrid',
      h('div', 'heatDays', [1, 5, 10, 15, 20, 25, 31].map((d) => h('span', { style: `grid-column:${d}` }, String(d)))),
      svg,
      h(
        'div',
        'heatKey',
        h('span', 'heatKeyRow', h('span', null, 'Less'), keySvg, h('span', null, 'More XP')),
        peak ? h('span', null, `Peak: ${peak.getUTCDate()} ${MONTHS[peak.getUTCMonth()]!.slice(0, 3)}, ${short(v.values[top]!)} XP`) : null,
      ),
    ),
  );
}

const tileEl = (it: Tile, cls = 'spotTile') =>
  h('div', cls, h('span', 'summaryLabel', it.label), h('span', 'spotTileValue', it.value), it.note ? h('span', 'summaryNote', it.note) : null);
// The summary grid: 2 to 4 columns of at least 100px, 24px kept between two values.
const TILE_COL_PX = 100;
const TILE_GAP_PX = 24;

/**
 * Places a tile grid's tiles: each takes the columns its widest line needs, rows are packed in order, as even as
 * they come (5 tiles: 3 and 2) and centred on half columns; the lead tile has a row of its own. Run once the grid
 * is in the page, and again when its width changes.
 */
function layoutTiles(grid: HTMLElement): void {
  const w = grid.clientWidth;
  if (!w) return;
  const tiles = [...grid.children] as HTMLElement[];
  const lead = (t: HTMLElement) => t.classList.contains('spotTileLead');
  const natural = tiles.map((t) => Math.max(...[...t.children].map((c) => c.scrollWidth)) + TILE_GAP_PX);
  // Equal columns as wide as the widest short tile (one that fits half the panel); a longer one spans more.
  const short = natural.filter((n, i) => !lead(tiles[i]!) && n <= w / 2);
  const max = Math.max(2, Math.min(4, Math.floor(w / Math.max(TILE_COL_PX, ...short))));
  const col = w / max;
  const need = tiles.map((t, i) => (lead(t) ? max : Math.min(max, Math.max(1, Math.ceil(natural[i]! / col)))));
  const units = need.reduce((a, b) => a + b, 0);
  const cols = Math.min(max, Math.max(...need, Math.ceil(units / Math.ceil(units / max))));
  const rows: number[][] = [];
  let used = cols;
  need.forEach((n, i) => {
    if (used + n > cols || lead(tiles[i]!)) {
      rows.push([]);
      used = 0;
    }
    rows[rows.length - 1]!.push(i);
    used += n;
  });
  grid.style.gridTemplateColumns = `repeat(${2 * cols}, minmax(0, 1fr))`;
  rows.forEach((row, r) => {
    const width = row.reduce((a, i) => a + need[i]!, 0);
    let at = 1 + (cols - width);
    row.forEach((i, k) => {
      const t = tiles[i]!;
      t.style.gridRow = String(r + 1);
      t.style.gridColumn = `${at} / span ${2 * need[i]!}`;
      t.classList.toggle('rowStart', k === 0);
      at += 2 * need[i]!;
    });
  });
}

/** The stat panel's content for one view; `lead` heads a grid on a row of its own. */
function spotStep(v: View, run: boolean, lead: Tile | null = null): HTMLElement {
  const label = (t?: string) => (t ? h('span', 'spotLabel', t) : null);
  if (v.kind === 'tiles') {
    return h(
      'div',
      'spotIn',
      label(v.label),
      h(
        'div',
        v.grid ? 'spotTiles spotTilesGrid' : 'spotTiles',
        v.grid && lead ? tileEl(lead, 'spotTile spotTileLead') : null,
        v.items.map((it) => tileEl(it)),
      ),
    );
  }
  if (v.kind === 'bars') return h('div', 'spotIn spotChart', label(v.label), monthBars(v));
  if (v.kind === 'heat') return h('div', 'spotIn spotChart', label(v.label), heatmap(v));
  if (v.kind === 'list') {
    return h(
      'div',
      'spotIn spotListIn',
      label(v.label),
      h('ul', 'spotList', v.items.map((it) => h('li', null, h('span', 'spotListName', it.label), h('span', 'spotListValue', it.value)))),
    );
  }
  const value = h('span', `spotRowValue${v.ehb ? ' spotRowKc' : ''}`);
  const ehb = v.ehb ? h('span', 'spotRowValue spotRowEhb') : null;
  if (run) {
    countUp(value, v.value);
    if (ehb) countUp(ehb, v.ehb!);
  } else {
    value.textContent = v.value;
    if (ehb) ehb.textContent = v.ehb!;
  }
  return h(
    'div',
    'spotIn',
    label(v.label),
    h(
      'div',
      `spotRow${ehb ? ' spotRowTwin' : ''}`,
      h('span', 'listIndex', String(v.i + 1)),
      h('span', 'spotRowName', v.name),
      ehb,
      value,
      v.meta ? h('span', 'spotRowMeta', v.meta) : null,
    ),
  );
}

interface Rotation {
  set: SceneRotation;
  i: number;
  acc: number;
  lap: number;
}

export interface StoryOpts {
  host: HTMLElement;
  recap: Recap;
  stage: Stage | null;
  /** The clock waits (under the loading screen) until release(). */
  waiting: boolean;
  onNew(): void;
  /** The music control: moved into the control bar once the story shows. */
  music?: HTMLElement | null;
  /**
   * localStorage key of "this recap was seen": a first viewing plays the cards in order; once the last card is
   * reached (or Browse is pressed) the recap is browsed - the card strip is up, nothing moves on by itself, and a
   * later visit opens on the summary.
   */
  seenKey?: string | null;
  /** A tile heading the summary's panel (the recaps made), null while unknown. */
  summaryLead?: () => Tile | null;
}

// The summary's "Bosses: all": each boss holds twice the mean of the summary's own scene turns (4x under reduced
// motion), within these bounds.
const BOSS_HOLD_MIN_MS = 16000;
const BOSS_HOLD_MAX_MS = 40000;

// Wheel: one step per gesture. The deltas of a gesture add up to WHEEL_STEP px before it moves; after a move nothing
// moves again for WHEEL_COOLDOWN_MS, nor until the wheel has been still for WHEEL_GAP_MS (trackpad inertia).
const WHEEL_STEP = 50;
const WHEEL_COOLDOWN_MS = 700;
const WHEEL_GAP_MS = 200;
const SWIPE_PX = 48;

// True when a wheel or swipe at `node` belongs to something between it and `root` that scrolls itself (an open
// list): that keeps the gesture and never moves the recap.
function inScroller(node: Element | null, root: Element): boolean {
  for (let n = node; n && n !== root; n = n.parentElement) {
    const oy = getComputedStyle(n).overflowY;
    if ((oy === 'auto' || oy === 'scroll') && n.scrollHeight > n.clientHeight + 1) return true;
  }
  return false;
}

// A card's name on the dock (its eyebrow, where that names it alone).
const THUMB: Record<string, string> = {
  year: 'The year',
  daily: 'Daily XP',
  best: 'Best stretches',
  xp: 'XP gained',
  mvp: 'MVP',
  'top-boss': 'Top bosses',
  bossers: 'Top bossers',
  skillbosses: 'Skilling bosses',
  records: 'Personal bests',
  clues: 'Clues and minigames',
  summary: 'Summary',
};
const thumbOf = (c: Card) => THUMB[c.id] ?? c.eyebrow;
// One short word a card, shown instead when the cards are too narrow for the names above (32px at most at 12px).
const SHORT: Record<string, string> = {
  year: 'Year',
  daily: 'Daily',
  best: 'Best',
  xp: 'XP',
  mvp: 'MVP',
  'top-boss': 'Bosses',
  bossers: 'Bosses',
  skillbosses: 'Skilling',
  members: 'Group',
  records: 'PBs',
  clues: 'Clues',
  milestones: 'Feats',
  competitions: 'Comps',
  summary: 'End',
};
const shortOf = (c: Card) => (c.eyebrow === 'Name changes' ? 'Names' : (SHORT[c.id] ?? thumbOf(c)));
// The dock's heading over each run of cards (player and group recaps; an unknown card joins the run before it).
const GROUP: Record<string, string> = {
  year: 'The year',
  daily: 'The year',
  best: 'The year',
  mvp: 'The year',
  xp: 'Skills',
  'top-boss': 'Bosses',
  bossers: 'Bosses',
  skillbosses: 'Bosses',
  members: 'The group',
  records: 'Achievements',
  clues: 'Achievements',
  milestones: 'Achievements',
  competitions: 'Achievements',
  summary: 'Summary',
};
const GROUP_RECAP: Record<string, string> = { milestones: 'The group', competitions: 'The group' };
const GROUP_SHORT: Record<string, string> = { 'The year': 'Year', Achievements: 'Feats', 'The group': 'Group', Summary: 'End' };

/** The cards in runs under one heading each, in card order. */
function dockGroups(cards: Card[]): { label: string; items: number[] }[] {
  const isGroup = cards.some((c) => c.id === 'members' || c.id === 'mvp' || c.id === 'bossers');
  const out: { label: string; items: number[] }[] = [];
  cards.forEach((c, i) => {
    const last = out[out.length - 1];
    const label = (isGroup && GROUP_RECAP[c.id]) || GROUP[c.id] || last?.label || 'The year';
    if (last && last.label === label) last.items.push(i);
    else out.push({ label, items: [i] });
  });
  return out;
}

function readSeen(key: string | null | undefined): boolean {
  if (!key) return false;
  try {
    return localStorage.getItem(key) === '1';
  } catch {
    return false;
  }
}

export interface Story {
  stop(): void;
  setBusy(on: boolean): void;
  release(): void;
  /** The summary's lead tile changed. */
  refresh(): void;
}

export function playStory({ host, recap, stage, waiting: wait, onNew, music = null, seenKey = null, summaryLead }: StoryOpts): Story {
  let waiting = wait;
  const { cards, outfit, seed } = recap;
  let at = 0;
  let held = false;
  // Browsing (not a first viewing): the strip of cards is up and nothing moves on to another card by itself.
  let browsing = readSeen(seenKey);
  let busy = false;
  let elapsed = 0;
  let viewAt = -1;
  let rowAt = -1;
  let rot: Rotation | null = null;
  let target: string | null = null;
  const shows = new Map<string, number>();
  let showing = 0;

  // ---- DOM ----
  const segs = cards.map(() => h('span', 'storySeg', h('span', 'storyFill')));
  const story = h('div', 'story', segs);
  const busyPill = h('div', { class: 'swapBusy', role: 'status', hidden: true }, h('span', 'spinner small'), h('span', null, 'Loading'));
  const eyebrow = h('div', 'eyebrow');
  const title = h('h1', 'title');
  const hero = h('div', 'hero', eyebrow, title);
  const spotFill = h('span', 'spotFill');
  const spot = h('section', { class: 'spot', 'aria-label': "This card's stat" });
  const prevNav = h('button', { type: 'button', class: 'spotNav', 'aria-label': 'Previous', onclick: () => step(-1) }, ICON.prev());
  const nextNav = h('button', { type: 'button', class: 'spotNav', 'aria-label': 'Next', onclick: () => step(1) }, ICON.next());
  const spotWrap = h('div', 'spotWrap', prevNav, spot, nextNav);
  const info = h('div', 'info infoDesk', hero, spotWrap);
  const position = h('span', 'position', '');
  const timerText = h('span', 'timerText', '');
  const timerFill = h('span', 'timerFill');
  const playBtn = h('button', { type: 'button', class: 'timer', onclick: () => togglePlay() }, ICON.pause(), timerText, timerFill);
  const cardPrev = h('button', { type: 'button', 'aria-label': 'Previous card', title: 'Previous card', onclick: () => go(at - 1) }, ICON.prev());
  const cardNext = h('button', { type: 'button', 'aria-label': 'Next card', title: 'Next card', onclick: () => go(at + 1) }, ICON.next());
  const browseBtn = h('button', { type: 'button', 'aria-label': 'Browse all cards', title: 'Browse all cards', onclick: () => browse() }, ICON.grid());
  // The dock at the bottom, while browsing: the cards in groups, all one size (shrunk to fit), the current one marked
  // (and the only one in the tab order).
  const thumbs = cards.map((c, i) =>
    h(
      'button',
      { type: 'button', class: 'thumb', title: c.title, 'aria-label': `${c.eyebrow}: ${c.title}`, tabindex: '-1', style: `--rv-i: ${i}`, onclick: () => go(i) },
      h('span', 'thumbLabel thumbLong', thumbOf(c)),
      h('span', 'thumbLabel thumbShort', shortOf(c)),
    ),
  );
  const groups = dockGroups(cards);
  const dock = h(
    'nav',
    { class: 'dock', 'aria-label': 'Recap cards', hidden: true, style: `--rv-n: ${cards.length}; --rv-g: ${groups.length}` },
    groups.map((g) => h('div', 'group', h('div', 'groupLabel', h('span', 'groupLong', g.label), h('span', 'groupShort', GROUP_SHORT[g.label] ?? g.label)), h('div', 'thumbs', g.items.map((i) => thumbs[i]!)))),
  );
  const musicPart = h('div', { class: 'deskBarPart musicPart', hidden: true });
  // The card's picker: which boss is fought on a fight card, which scene holds the final card (or Shuffle).
  const varyBox = h('div', { class: 'deskBarPart vary', hidden: true });
  const bar = h(
    'div',
    'deskBar',
    h('div', { class: 'deskBarPart actions', role: 'group', 'aria-label': 'Cards' }, cardPrev, position, cardNext, browseBtn),
    varyBox,
    // Replay (the timer while the story plays) and New recap: one box, a hairline between them.
    h(
      'div',
      { class: 'deskBarPart actions runs', role: 'group', 'aria-label': 'Recap playback' },
      playBtn,
      h('span', { class: 'barSep', 'aria-hidden': 'true' }),
      h('button', { type: 'button', class: 'newRecap', 'aria-label': 'New recap', title: 'New recap', onclick: () => onNew() }, ICON.plus(), 'New recap'),
    ),
    musicPart,
  );
  const scene = h('div', stage ? 'scene' : 'scene statsOnly', story, dock, busyPill, info, bar);
  host.append(scene);
  // The one music control: into the bar once the recap shows (over the loading screen until then).
  const placeMusic = () => {
    if (!music || waiting) return;
    musicPart.append(music);
    musicPart.hidden = false;
  };
  placeMusic();

  // ---- the card's views ----
  const card = () => cards[at]!;
  const viewsOf = (c: Card) => (c.rows ? c.rows.map((r) => r.view) : c.views);
  const viewTimes = (c: Card): number[] => {
    const n = viewsOf(c).length;
    if (c.rows) return c.rows.map(() => ROW_MS);
    if (c.viewMs && c.viewMs.length === n) {
      // The last view takes whatever is left of the card's time.
      const t = [...c.viewMs];
      t[n - 1] = Math.max(t[n - 1]!, c.ms - t.slice(0, -1).reduce((a, b) => a + b, 0));
      return t;
    }
    return Array.from({ length: n }, () => c.ms / Math.max(1, n));
  };
  const viewAtTime = (c: Card, t: number) => {
    const times = viewTimes(c);
    let s = 0;
    for (let i = 0; i < times.length; i++) {
      s += times[i]!;
      if (t < s) return i;
    }
    return times.length - 1;
  };
  const viewStart = (c: Card, i: number) => viewTimes(c).slice(0, i).reduce((a, b) => a + b, 0);

  const layoutGrid = () => {
    const grid = spot.querySelector<HTMLElement>('.spotTilesGrid');
    if (grid) layoutTiles(grid);
  };
  // Widths are measured in the pixel font: again once it is in.
  void document.fonts?.ready.then(layoutGrid);

  function showView(i: number, enter: boolean): void {
    const c = card();
    const views = viewsOf(c);
    const v = views[Math.max(0, Math.min(views.length - 1, i))];
    viewAt = i;
    hideTip();
    spot.replaceChildren(...(v ? [spotStep(v, true, summaryLead?.() ?? null)] : []), spotFill);
    layoutGrid();
    if (enter) spot.classList.add('spotEnter');
    else spot.classList.remove('spotEnter');
    // The wash crossing the panel over this view's time.
    const times = c.rotNav && rot ? rot.set.rotate.map((_, j) => rot!.set.times?.[j] ?? rot!.set.every) : viewTimes(c);
    const ms = times[Math.min(i, times.length - 1)] ?? c.ms;
    spotFill.style.animation = 'none';
    void spotFill.offsetWidth;
    spotFill.style.animation = `rvFill ${Math.round(ms)}ms linear both`;
    spotFill.style.animationPlayState = held || busy ? 'paused' : 'running';
    const canPrev = at > 0 || i > 0;
    prevNav.disabled = !canPrev;
    const n = c.rotNav && rot ? rot.set.rotate.length : views.length;
    nextNav.disabled = at === cards.length - 1 && i >= n - 1;
  }

  // ---- the stage ----
  const inputOf = (c: Card, slot: string | null): SceneInput => ({ ...c.scene, ...(slot ? { slot } : {}) });
  /** A fight card's boss picked by hand (card id -> slot), kept for the page's life. */
  const picked = new Map<string, string>();
  /** The final card's scene held by hand (an index into its rotation), null = Shuffle. */
  let pinned: number | null = null;
  /** The final card fighting the bosses instead of its scenes: 'all' turns through them, a slot holds that one. */
  let bossPick: string | null = null;
  let bossDeck: string[] = [];
  let bossI = 0;
  let bossAcc = 0;
  let bossLap = 0;
  // A boss card's scene with another boss: the first boss list, else any fight card.
  const fightCard = cards.find((c) => c.rows && !c.empty) ?? cards.find((c) => !c.empty) ?? null;
  const summaryBosses = () => (stage && fightCard ? recap.bossChoices.filter((b) => stage.has(b.slot)) : []);
  const bossHold = () => {
    const t = rot?.set.times?.length ? rot.set.times : [rot?.set.every ?? 0];
    const mean = t.reduce((a, b) => a + b, 0) / t.length;
    const ms = Math.min(BOSS_HOLD_MAX_MS, Math.max(BOSS_HOLD_MIN_MS, 2 * mean));
    return matchMedia('(prefers-reduced-motion: reduce)').matches ? 2 * ms : ms;
  };
  /** Deals the bosses afresh each lap, never the last one shown first. */
  function dealBosses(): void {
    const slots = summaryBosses().map((b) => b.slot);
    const last = bossDeck[bossDeck.length - 1];
    bossDeck = shuffled(slots, seeded(seed + 104729 * (bossLap + 1)));
    if (bossDeck.length > 1 && bossDeck[0] === last) bossDeck.push(bossDeck.shift()!);
    bossLap++;
    bossI = 0;
  }
  function stageBoss(): void {
    if (!stage || !fightCard || !bossPick) return;
    if (bossPick === 'all' && !bossDeck.length) dealBosses();
    const slot = bossPick === 'all' ? bossDeck[bossI % Math.max(1, bossDeck.length)] : bossPick;
    if (!slot || !stage.has(slot)) return;
    target = slot;
    const set = sceneFor(inputOf(fightCard, slot), outfit, seed, showing);
    // One group: each boss fades into the next.
    stage.set({ target, scene: set && !isRotation(set) ? set : null, empty: false, group: 'summary-bosses' });
  }
  function turnBoss(): void {
    bossAcc = 0;
    bossI++;
    if (bossI >= bossDeck.length) dealBosses();
    stageBoss();
  }

  function stageRow(c: Card, i: number): void {
    if (!stage) return;
    if (picked.has(c.id)) return stagePicked(c);
    const r = c.rows![i]!;
    const kind = r.slot ? SKILL_SLOT[r.slot] : undefined;
    if (kind) return stageSkill(c, kind);
    // A row whose boss the stage has no model for fights the nearest listed boss it has, never the last card's scene.
    const ok = (s: string | null): s is string => !!s && stage.has(s);
    const slot = ok(r.slot) ? r.slot : (c.rows!.map((x) => x.slot).find(ok) ?? recap.ring.find(ok) ?? null);
    if (!slot) return;
    if (slot === target && !ok(r.slot)) return;
    target = slot;
    const set = sceneFor(inputOf(c, slot), outfit, seed, showing);
    stage.set({ target, scene: set && !isRotation(set) ? set : null, empty: false, group: c.id });
  }
  /** A skilling boss is never fought: one of its skilling scenes, picked per showing, on an empty stage. */
  function stageSkill(c: Card, kind: string): void {
    const set = sceneFor({ id: 'skillbosses', empty: true, kind }, outfit, seed, showing);
    const parts = isRotation(set) ? set.rotate : set ? [set] : [];
    const scene = parts[Math.floor(seeded(seed + 7919 * (showing + 1))() * parts.length)] ?? null;
    stage?.set({ target, scene, empty: true, group: c.id });
  }
  /** The card's fight against the boss picked for it. */
  function stagePicked(c: Card): void {
    const slot = picked.get(c.id)!;
    if (!stage?.has(slot)) return;
    target = slot;
    const set = sceneFor(inputOf(c, slot), outfit, seed, showing);
    stage.set({ target, scene: set && !isRotation(set) ? set : null, empty: false, group: c.id });
  }
  function stageCard(c: Card): void {
    rot = null;
    if (!c.empty && picked.has(c.id)) {
      stagePicked(c);
      return;
    }
    if (c.rows) {
      stageRow(c, 0);
      return;
    }
    const set = sceneFor(inputOf(c, c.boss), outfit, seed, showing);
    if (isRotation(set)) {
      rot = { set, i: 0, acc: 0, lap: 0 };
      sendRotation();
      return;
    }
    if (c.id === 'summary' && bossPick) return stageBoss();
    if (!c.empty && c.boss) target = c.boss;
    stage?.set({ target, scene: set, empty: c.empty, group: null });
  }
  function sendRotation(): void {
    if (!rot) return;
    const c = card();
    if (c.id === 'summary' && bossPick) return stageBoss();
    const n = rot.set.rotate.length;
    const at = c.id === 'summary' && pinned !== null ? pinned : rot.i % n;
    const scene = rot.set.rotate[at]!;
    stage?.set({ target, scene, empty: c.empty, group: c.id === 'summary' ? null : c.id });
    const next = pinned !== null || at === n - 1 ? null : rot.set.rotate[(at + 1) % n]!;
    stage?.preload(next);
  }
  function turnRotation(by = 1): void {
    if (!rot) return;
    const c = card();
    const n = rot.set.rotate.length;
    rot.i += by;
    rot.acc = 0;
    const lap = Math.floor(rot.i / n);
    if (lap !== rot.lap) {
      // Each lap draws afresh.
      rot.lap = lap;
      const set = sceneFor(inputOf(c, c.boss), outfit, seed, showing + lap);
      if (isRotation(set)) rot.set = set;
      // A new lap of the final card is a new order: its picker lists it.
      if (c.id === 'summary') buildVary(c);
    }
    sendRotation();
    if (c.rotNav) showView(rot.i % n, false);
  }

  // ---- moving between cards ----
  function paintSegs(): void {
    segs.forEach((s, i) => {
      const f = s.firstElementChild as HTMLElement;
      f.style.transform = i < at ? 'scaleX(1)' : i > at ? 'scaleX(0)' : `scaleX(${Math.min(1, elapsed / card().ms)})`;
    });
  }
  /**
   * Shows card i. `toLast`: an arrow stepping back past a card's first view lands on the previous card's last view
   * (or its last scene), held there. Moving to another card lets a held story run on again.
   */
  function go(i: number, toLast = false): void {
    if (i < 0 || i >= cards.length) return;
    at = i;
    elapsed = 0;
    viewAt = -1;
    rowAt = -1;
    held = false;
    const c = card();
    // Focus in the dock follows the current card (keys move it through the cards).
    const dockFocus = dock.contains(document.activeElement);
    thumbs.forEach((t, j) => {
      t.classList.toggle('thumbCurrent', j === at);
      t.tabIndex = j === at ? 0 : -1;
      if (j === at) t.setAttribute('aria-current', 'step');
      else t.removeAttribute('aria-current');
    });
    if (dockFocus) thumbs[at]!.focus({ preventScroll: true });
    if (!dock.hidden) thumbs[at]!.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    showing = shows.get(c.id) ?? 0;
    shows.set(c.id, showing + 1);
    scene.dataset.card = c.id;
    eyebrow.textContent = c.eyebrow;
    title.textContent = c.title;
    hero.classList.remove('enter');
    void hero.offsetWidth;
    hero.classList.add('enter');
    position.textContent = `${at + 1} / ${cards.length}`;
    cardPrev.disabled = at === 0;
    cardNext.disabled = at === cards.length - 1;
    stageCard(c);
    buildVary(c);
    if (c.rows) rowAt = 0;
    showView(0, true);
    // The first viewing ends on reaching the last card: from there the recap is browsed.
    if (!browsing && at === cards.length - 1) browse();
    if (toLast) {
      const n = c.rotNav && rot ? rot.set.rotate.length : viewsOf(c).length;
      if (n > 1) setView(n - 1);
      held = true;
    }
    paintSegs();
    paintTimer();
    requestAnimationFrame(sendInset);
  }

  /** Browsing: the strip of cards is up, the story no longer moves on by itself, later visits open on the summary. */
  function browse(): void {
    // The first viewing ends on this visit: the dock rises in.
    if (!browsing) dock.classList.add('dockReveal');
    browsing = true;
    held = false;
    if (seenKey) {
      try {
        localStorage.setItem(seenKey, '1');
      } catch {
        // blocked: this visit browses anyway
      }
    }
    paintMode();
  }
  function paintMode(): void {
    dock.hidden = !browsing;
    story.hidden = browsing;
    browseBtn.hidden = browsing;
    scene.classList.toggle('browsing', browsing);
    paintTimer();
    if (browsing) requestAnimationFrame(() => thumbs[at]?.scrollIntoView({ block: 'nearest', inline: 'nearest' }));
    requestAnimationFrame(sendInset);
  }
  /** Plays the cards from the first again. */
  function replay(): void {
    browsing = false;
    dock.classList.remove('dockReveal');
    paintMode();
    go(0);
  }
  function buildVary(c: Card): void {
    varyBox.replaceChildren();
    varyBox.hidden = true;
    if (!stage) return;
    if (!c.empty && recap.bossChoices.length > 1) {
      const choices = [{ value: '', label: 'Boss: as listed' }, ...recap.bossChoices.filter((b) => stage.has(b.slot)).map((b) => ({ value: b.slot, label: b.name }))];
      const dd = dropdown('boss-pick', choices, picked.get(c.id) ?? '', (v) => {
        if (v) picked.set(c.id, v);
        else picked.delete(c.id);
        // A pick holds the story on this card, so the reader sees the fight they chose.
        held = true;
        paintTimer();
        if (v) stagePicked(c);
        else if (c.rows) {
          target = null;
          stageRow(c, Math.max(0, rowAt));
        } else stageCard(c);
      }, { up: true, label: 'Boss on stage', split: 1 });
      varyBox.append(dd.el);
      varyBox.hidden = false;
    } else if (c.id === 'summary' && ((rot && rot.set.rotate.length > 1) || summaryBosses().length > 1)) {
      // Shuffle and "Bosses: all" turn by themselves; then each scene, then each boss, held.
      const names = rot ? rot.set.rotate.map((sc, i) => sceneName(sc, i)) : [];
      const bosses = summaryBosses();
      const choices = [
        { value: 'shuffle', label: 'Shuffle' },
        ...(bosses.length > 1 ? [{ value: 'boss:all', label: 'Bosses: all' }] : []),
        ...names.map((n, i) => ({ value: String(i), label: n })),
        ...bosses.map((b) => ({ value: `boss:${b.slot}`, label: b.name, hint: 'Boss' })),
      ];
      const now = bossPick ? `boss:${bossPick}` : pinned === null ? 'shuffle' : String(pinned);
      const dd = dropdown('scene-pick', choices, now, (v) => {
        const was = bossPick;
        bossPick = v.startsWith('boss:') ? v.slice(5) : null;
        pinned = bossPick || v === 'shuffle' ? null : Number(v);
        if (rot) {
          if (pinned !== null) rot.i = pinned;
          rot.acc = 0;
        }
        bossAcc = 0;
        if (bossPick === 'all' && was !== 'all') dealBosses();
        if (bossPick) stageBoss();
        else if (rot) sendRotation();
        else stageCard(c);
      }, { up: true, label: 'Scene on stage', split: bosses.length > 1 ? 2 : 1 });
      varyBox.append(dd.el);
      varyBox.hidden = false;
    }
    requestAnimationFrame(sendInset);
  }

  /** The panel's arrows: through the card's views, then on to the next or previous card. */
  // A press of the arrows (or a key, the wheel, a swipe) moves through the card's views, then on to the next or
  // previous card. While the story plays, a step inside a card holds it there (the timer shows Resume).
  function step(by: number): void {
    const c = card();
    const n = c.rotNav && rot ? rot.set.rotate.length : viewsOf(c).length;
    const cur = c.rotNav && rot ? rot.i % n : viewAt;
    const to = cur + by;
    if (to < 0) {
      if (at > 0) go(at - 1, true);
      return;
    }
    if (to >= n) {
      if (at < cards.length - 1) go(at + 1);
      return;
    }
    setView(to);
    if (!browsing) held = true;
    paintTimer();
    spotFill.style.animationPlayState = held || busy ? 'paused' : 'running';
  }
  /** Puts the card on view `to` (a row, a rotation's scene or a panel view). */
  function setView(to: number): void {
    const c = card();
    if (c.rotNav && rot) {
      const n = rot.set.rotate.length;
      turnRotation(to - (rot.i % n));
      elapsed = Math.min(c.ms - 1, (c.ms / n) * to);
    } else {
      elapsed = viewStart(c, to);
      if (c.rows) {
        rowAt = to;
        stageRow(c, to);
      }
      showView(to, false);
    }
    paintSegs();
  }
  function togglePlay(): void {
    if (browsing) {
      replay();
      return;
    }
    held = !held;
    paintTimer();
    spotFill.style.animationPlayState = held || busy ? 'paused' : 'running';
  }
  function paintTimer(): void {
    const icon = browsing ? ICON.replay() : held ? ICON.play() : ICON.pause();
    playBtn.firstElementChild!.replaceWith(icon);
    const left = Math.max(0, Math.ceil((card().ms - elapsed) / 1000));
    // Written only when it changes: every write is a DOM change the text snapper answers.
    const t = browsing ? 'Replay' : held ? 'Resume' : `${left}s`;
    if (timerText.textContent !== t) timerText.textContent = t;
    playBtn.setAttribute('aria-label', browsing ? 'Replay recap' : held ? 'Resume recap' : 'Pause recap');
    timerFill.style.transform = browsing ? 'scaleX(0)' : `scaleX(${Math.min(1, elapsed / card().ms)})`;
  }

  // The stage under the stack on a narrow screen: the sim frames each scene in what is left above it.
  function sendInset(): void {
    layoutGrid();
    // The stack ends one gap over the bar, whatever height the bar wraps to.
    info.style.setProperty('--rv-bar-h', `${bar.offsetHeight}px`);
    // The bar and the stack stand on the dock while it is up; a wide stage frames its scene above it.
    const dockH = dock.hidden ? 0 : dock.offsetHeight;
    scene.style.setProperty('--rv-dock-h', `${dockH}px`);
    if (!stage) return;
    const tall = window.innerWidth < window.innerHeight * 1.2;
    stage.tall(tall);
    const top = info.getBoundingClientRect().top;
    const stackTop = Math.min(hero.getBoundingClientRect().top, top + info.offsetHeight);
    stage.inset({ top: 0, bottom: tall ? Math.max(0, Math.round(window.innerHeight - stackTop)) : dockH });
  }

  // ---- the clock ----
  let last = performance.now();
  const timer = window.setInterval(() => {
    const now = performance.now();
    const dt = Math.min(500, now - last);
    last = now;
    if (document.hidden || busy || waiting) return;
    const c = card();
    // A rotation keeps turning while the card is held (a reader watching it would otherwise see one scene).
    if (c.id === 'summary' && bossPick) {
      if (bossPick === 'all' && bossDeck.length > 1 && (bossAcc += dt) >= bossHold()) turnBoss();
    } else if (rot && rot.set.rotate.length > 1 && !(c.id === 'summary' && pinned !== null)) {
      rot.acc += dt;
      const n = rot.set.rotate.length;
      const ms = rot.set.times?.[rot.i % n] ?? rot.set.every;
      if (rot.acc >= ms) turnRotation(1);
    }
    if (held) return;
    elapsed += dt;
    if (elapsed >= c.ms) {
      if (!browsing && at < cards.length - 1) {
        go(at + 1);
        return;
      }
      // Browsing: the card's views go round again, the card stays.
      elapsed = 0;
      if (c.rows) {
        rowAt = 0;
        stageRow(c, 0);
      }
      if (!c.rotNav) showView(0, false);
    }
    if (c.rows) {
      const r = Math.min(c.rows.length - 1, Math.floor(elapsed / ROW_MS));
      if (r !== rowAt) {
        rowAt = r;
        stageRow(c, r);
        showView(r, false);
      }
    } else if (!c.rotNav) {
      const v = viewAtTime(c, elapsed);
      if (v !== viewAt) showView(v, false);
    }
    paintSegs();
    paintTimer();
  }, TICK_MS);

  const setBusy = (on: boolean) => {
    busy = on;
    busyPill.hidden = !on;
    spotFill.style.animationPlayState = held || busy ? 'paused' : 'running';
  };
  // Keys: Right / Down / Page Down step on, Left / Up / Page Up step back, Home and End the first and last card,
  // Space pauses or resumes. Never while a field, a dropdown or a chart (its own arrows) has the key.
  const onKey = (e: KeyboardEvent) => {
    if (waiting || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const t = e.target as HTMLElement | null;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.closest('.dd'))) return;
    if (['ArrowRight', 'ArrowDown', 'PageDown'].includes(e.key)) step(1);
    else if (['ArrowLeft', 'ArrowUp', 'PageUp'].includes(e.key)) step(-1);
    else if (e.key === 'Home') go(0);
    else if (e.key === 'End') go(cards.length - 1);
    else if (e.key === ' ' && t?.tagName !== 'BUTTON') togglePlay();
    else return;
    e.preventDefault();
  };
  // The wheel and a sideways swipe do what the arrows do. Nothing over a thing that scrolls itself (an open list),
  // a pinch zoom or the music slider.
  let wheelAcc = 0;
  let wheelAt = 0;
  let wheelUntil = 0;
  let wheelBusy = false;
  const onWheel = (e: WheelEvent) => {
    if (waiting || e.ctrlKey) return;
    const t = e.target as Element;
    // Over the dock a plain wheel scrolls it sideways when it overflows.
    if (t.closest('.dock')) {
      if (dock.scrollWidth > dock.clientWidth && Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        e.preventDefault();
        dock.scrollLeft += e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
      }
      return;
    }
    if (t.closest('.dd-list, .music') || inScroller(t, scene)) return;
    e.preventDefault();
    const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    const now = performance.now();
    const gap = now - wheelAt;
    wheelAt = now;
    if (wheelBusy) {
      if (now < wheelUntil || gap < WHEEL_GAP_MS) return;
      wheelBusy = false;
    }
    if (gap > WHEEL_GAP_MS) wheelAcc = 0;
    wheelAcc += e.deltaMode === 1 ? delta * 16 : e.deltaMode === 2 ? delta * 400 : delta;
    if (Math.abs(wheelAcc) < WHEEL_STEP) return;
    const d = wheelAcc > 0 ? 1 : -1;
    wheelAcc = 0;
    wheelBusy = true;
    wheelUntil = now + WHEEL_COOLDOWN_MS;
    step(d);
  };
  let touch: { x: number; y: number } | null = null;
  const onTouchStart = (e: TouchEvent) => {
    const p = e.touches[0];
    const t = e.target as Element;
    touch = p && e.touches.length === 1 && !t.closest('.dd-list, .music, .dock') && !inScroller(t, scene) ? { x: p.clientX, y: p.clientY } : null;
  };
  const onTouchEnd = (e: TouchEvent) => {
    const from = touch;
    touch = null;
    const p = e.changedTouches[0];
    if (!from || !p || waiting) return;
    const dx = from.x - p.clientX;
    if (Math.abs(dx) >= SWIPE_PX && Math.abs(dx) > 1.5 * Math.abs(from.y - p.clientY)) step(dx > 0 ? 1 : -1);
  };
  window.addEventListener('keydown', onKey);
  window.addEventListener('resize', sendInset);
  scene.addEventListener('wheel', onWheel, { passive: false });
  scene.addEventListener('touchstart', onTouchStart, { passive: true });
  scene.addEventListener('touchend', onTouchEnd, { passive: true });
  // A visit after the recap was seen opens on the summary, browsing.
  go(browsing ? cards.length - 1 : 0);
  paintMode();

  return {
    stop() {
      window.clearInterval(timer);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', sendInset);
      hideTip();
      scene.remove();
    },
    setBusy,
    refresh() {
      if (card().id !== 'summary') return;
      const t = summaryLead?.() ?? null;
      const grid = spot.querySelector('.spotTilesGrid');
      if (!t || !grid) return;
      const el = tileEl(t, 'spotTile spotTileLead');
      const old = grid.querySelector('.spotTileLead');
      if (old) old.replaceWith(el);
      else grid.prepend(el);
      layoutTiles(grid as HTMLElement);
    },
    release() {
      if (!waiting) return;
      waiting = false;
      // The opening card starts now (its scene is already on the stage): its title and panel come in again.
      elapsed = 0;
      hero.classList.remove('enter');
      void hero.offsetWidth;
      hero.classList.add('enter');
      showView(Math.max(0, viewAt), true);
      placeMusic();
      requestAnimationFrame(sendInset);
      last = performance.now();
    },
  };
}
