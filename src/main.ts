import './style.css';
import { full, h } from './dom';
import type { GroupYear, SourceId, YearData } from './model';
import { buildRecap, type Recap } from './cards';
import { buildGroupRecap } from './groupCards';
import { playStory, type Story } from './story';
import { TrackerError, type LoadProgress, type OnProgress } from './sources/common';
import { dropdown } from './dropdown';
import { cmlProfileUrl, fetchCml } from './sources/cml';
import { fetchWom, fetchWomGroup, searchWomGroups, womGroupUrl, womProfileUrl, type WomGroupHit } from './sources/wom';
import { canDrawStage, Stage } from './stage';
import { keepSnapped } from './snap';
import { startMusic, type Music } from './music';
import { countLine, counter } from './counter';
import type { Tile } from './cards';

interface Source {
  id: SourceId;
  name: string;
  site: string;
  fetch(name: string, year: number, signal?: AbortSignal, onProgress?: OnProgress): Promise<YearData>;
  profile(name: string): string;
  /** Trackers with groups: a group's year by id (`known` = its name where the page has it already). */
  group?: {
    fetch(id: number, year: number, known: string | null, signal?: AbortSignal, onProgress?: OnProgress): Promise<GroupYear>;
    page(id: number): string;
    /** Finds groups by name (else they are entered by id). */
    search?(query: string, signal?: AbortSignal): Promise<WomGroupHit[]>;
  };
}

const SOURCES: Source[] = [
  {
    id: 'wom', name: 'Wise Old Man', site: 'wiseoldman.net', fetch: fetchWom, profile: womProfileUrl,
    group: { fetch: fetchWomGroup, page: womGroupUrl, search: searchWomGroups },
  },
  { id: 'cml', name: 'CrystalMathLabs', site: 'crystalmathlabs.com', fetch: fetchCml, profile: cmlProfileUrl },
];

type Kind = 'player' | 'group';
type Target = { kind: 'player'; name: string } | { kind: 'group'; id: number; name: string | null };

const SOURCE_KEY = 'recap.source';
const NAME_KEY = 'recap.name';
const KIND_KEY = 'recap.kind';
const GROUP_KEY = 'recap.group';
const FIRST_YEAR = 2020;
const RSN = /^[A-Za-z0-9 _-]{1,12}$/;
const GROUP_MAX = 40;

const app = document.getElementById('app')!;
// Pixel text on whole device pixels, wherever centring would put it on a half one.
keepSnapped(app);
let stage: Stage | null = null;
let teardown: (() => void) | null = null;
// The recap music: one track per page load, started with the first recap and kept playing until the page is left.
// Its one control sits top right (over the loading screen and the form) until a story moves it into its bar.
let music: Music | null = null;
const musicDock = h('div', 'musicDock');
document.body.append(musicDock);
const dockMusic = () => {
  if (music && music.control.parentElement !== musicDock) musicDock.append(music.control);
};

function clear(): void {
  teardown?.();
  teardown = null;
  app.replaceChildren();
  dockMusic();
}

function dropStage(): void {
  stage?.destroy();
  stage = null;
}

const sourceOf = (id: SourceId) => SOURCES.find((s) => s.id === id)!;

// ---- form ---------------------------------------------------------------------------------------------------------

interface Prefill {
  kind?: Kind;
  name?: string;
  group?: string;
  source?: SourceId;
  year?: number;
  error?: HTMLElement | string;
}

function showForm(prefill: Prefill = {}): void {
  clear();
  dropStage();
  const ctl = new AbortController();
  // The recaps made so far, once the counter answers (nothing without one).
  const countEl = h('p', { class: 'formCount', hidden: true });
  const paintCount = () => {
    const t = counter.totals();
    countEl.hidden = !t;
    if (t) countEl.textContent = countLine(t);
  };
  paintCount();
  const unlisten = counter.listen(paintCount);
  teardown = () => {
    ctl.abort();
    unlisten();
  };
  const now = new Date().getUTCFullYear();
  let source: SourceId = prefill.source ?? ((localStorage.getItem(SOURCE_KEY) as SourceId) || 'wom');
  if (!SOURCES.some((s) => s.id === source)) source = 'wom';
  let kind: Kind = prefill.kind ?? (localStorage.getItem(KIND_KEY) === 'group' ? 'group' : 'player');
  if (kind === 'group' && !sourceOf(source).group) source = 'wom';
  const text = { player: prefill.name ?? localStorage.getItem(NAME_KEY) ?? '', group: prefill.group ?? localStorage.getItem(GROUP_KEY) ?? '' };

  const name = h('input', { id: 'rsn', class: 'input', type: 'text', autocomplete: 'off', spellcheck: false });
  const nameLabel = h('label', { class: 'label', for: 'rsn' });
  const years = Array.from({ length: now - FIRST_YEAR + 1 }, (_, i) => String(now - i));
  const year = dropdown('year', years.map((y) => ({ value: y, label: y })), String(prefill.year ?? now), () => {});
  const trackerSlot = h('div', 'dd-slot');
  const picks = h('ul', { class: 'groupPicks', role: 'list', hidden: true });
  const err = h('div', { class: 'error', role: 'alert' }, prefill.error ?? '');
  if (!prefill.error) err.hidden = true;
  const go = h('button', { type: 'submit', class: 'go' });
  const say = (msg: string | HTMLElement) => {
    err.replaceChildren(msg);
    err.hidden = false;
  };

  // Only the trackers with groups are offered for a group recap.
  const paint = () => {
    const list = SOURCES.filter((s) => kind === 'player' || s.group);
    trackerSlot.replaceChildren(
      dropdown('tracker', list.map((s) => ({ value: s.id, label: s.name, hint: s.site })), source, (v) => {
        source = v;
        paint();
      }).el,
    );
    name.value = text[kind];
    name.maxLength = kind === 'player' ? 12 : GROUP_MAX;
    nameLabel.textContent = kind === 'player' ? 'RuneScape name' : sourceOf(source).group?.search ? 'Group name or ID' : 'Group ID';
    go.textContent = kind === 'player' ? 'Make my recap' : 'Make the group recap';
    picks.hidden = true;
  };
  const kindPick = dropdown<Kind>('kind', [{ value: 'player', label: 'Player' }, { value: 'group', label: 'Group' }], kind, (v) => {
    text[kind] = name.value;
    kind = v;
    if (kind === 'group' && !sourceOf(source).group) source = 'wom';
    err.hidden = true;
    paint();
  });
  name.addEventListener('input', () => (text[kind] = name.value));
  paint();

  const startGroup = (id: number, gname: string | null, typed: string) => {
    localStorage.setItem(KIND_KEY, 'group');
    localStorage.setItem(GROUP_KEY, typed);
    localStorage.setItem(SOURCE_KEY, source);
    void start({ kind: 'group', id, name: gname }, source, Number(year.value()));
  };

  async function findGroup(q: string): Promise<void> {
    const src = sourceOf(source);
    if (/^\d{1,9}$/.test(q)) return startGroup(Number(q), null, q);
    if (!src.group?.search) {
      say(`${src.name} finds groups by id: the number at the end of the group page's address on ${src.site}.`);
      return;
    }
    go.disabled = true;
    let hits: WomGroupHit[];
    try {
      hits = await src.group.search(q, ctl.signal);
    } catch (e) {
      if ((e as Error).name === 'AbortError') return;
      go.disabled = false;
      say(e instanceof TrackerError ? e.message : 'Something went wrong asking the tracker.');
      return;
    }
    go.disabled = false;
    const exact = hits.filter((g) => g.name.toLowerCase() === q.toLowerCase());
    if (exact.length === 1 || hits.length === 1) {
      const g = exact[0] ?? hits[0]!;
      return startGroup(g.id, g.name, q);
    }
    if (!hits.length) {
      say(`${src.name} has no group called "${q}".`);
      return;
    }
    // Several: the reader picks one.
    picks.replaceChildren(
      h('li', 'groupPicksHead', 'Which group?'),
      ...hits.slice(0, 6).map((g) =>
        h(
          'li',
          null,
          h(
            'button',
            { type: 'button', class: 'dd-item groupPick', onclick: () => startGroup(g.id, g.name, g.name) },
            h('span', 'dd-label', g.name),
            h('span', 'dd-hint', `${g.members.toLocaleString('en-US')} members, id ${g.id}`),
          ),
        ),
      ),
    );
    picks.hidden = false;
    (picks.querySelector('button') as HTMLButtonElement | null)?.focus();
  }

  const form = h(
    'form',
    {
      class: 'card form',
      onsubmit: (e: Event) => {
        e.preventDefault();
        err.hidden = true;
        const n = name.value.trim().replace(/\s+/g, ' ');
        if (kind === 'group') {
          if (!n) {
            say(sourceOf(source).group?.search ? 'Enter a group name or its id.' : 'Enter the group id.');
            name.focus();
            return;
          }
          void findGroup(n);
          return;
        }
        if (!RSN.test(n)) {
          say('A RuneScape name is 1 to 12 letters, numbers, spaces, - or _.');
          name.focus();
          return;
        }
        localStorage.setItem(KIND_KEY, 'player');
        localStorage.setItem(NAME_KEY, n);
        localStorage.setItem(SOURCE_KEY, source);
        void start({ kind: 'player', name: n }, source, Number(year.value()));
      },
    },
    h('h1', 'form-title', 'OSRS Recap'),
    h(
      'div',
      'field-row field-row-lead',
      h('div', 'field', h('label', { class: 'label', for: 'kind' }, 'Recap of'), kindPick.el),
      h('div', 'field', nameLabel, name),
    ),
    picks,
    h(
      'div',
      'field-row',
      h('div', 'field', h('label', { class: 'label', for: 'tracker' }, 'Tracker'), trackerSlot),
      h('div', 'field narrow', h('label', { class: 'label', for: 'year' }, 'Year'), year.el),
    ),
    err,
    go,
    countEl,
  );
  app.append(h('div', 'center', form));
  name.focus();
}

// ---- loading ------------------------------------------------------------------------------------------------------

/** The loading screen over the page, faded out once the recap and its stage are in. */
function loader(first: string) {
  const text = h('span', { class: 'loadingText', role: 'status' }, first);
  const fill = h('span', 'loadFill');
  const barEl = h('span', { class: 'loadBar', 'aria-hidden': 'true', style: 'visibility:hidden' }, fill);
  const detail = h('span', { class: 'loadDetail', style: 'visibility:hidden' }, 'Game cache from OpenRS2: connecting...');
  // The tracker's calls, in the same bar and line as the cache; shown only while a load asks the tracker (not cached).
  const askFill = h('span', 'loadFill');
  const askBar = h('span', { class: 'loadBar', 'aria-hidden': 'true', style: 'display:none' }, askFill);
  const askDetail = h('span', { class: 'loadDetail', style: 'display:none' });
  let ask: LoadProgress | null = null;
  let waitUntil = 0;
  let waitTimer = 0;
  const showAsk = () => {
    if (!ask) return;
    const left = Math.ceil((waitUntil - Date.now()) / 1000);
    const calls = `${ask.done} of ${ask.total} calls`;
    askDetail.textContent = left > 0 ? `Tracker is busy, waiting ${left} s (${calls})` : `${ask.note} (${calls})`;
  };
  const back = h('button', { type: 'button', class: 'linkBtn' }, 'Back');
  const el = h('div', 'loader', h('span', 'spinner'), text, askBar, askDetail, barEl, detail, h('div', 'loaderLinks', back));
  return {
    el,
    back,
    say: (t: string) => (text.textContent = t),
    /** The tracker's progress; null once its answer is in. */
    asking(p: LoadProgress | null) {
      ask = p;
      askBar.style.display = askDetail.style.display = p ? '' : 'none';
      window.clearInterval(waitTimer);
      if (!p) return;
      askFill.style.transform = `scaleX(${p.total ? p.done / p.total : 0})`;
      waitUntil = p.waitMs > 0 ? Date.now() + p.waitMs : 0;
      if (waitUntil) waitTimer = window.setInterval(showAsk, 1000);
      showAsk();
    },
    progress(p: { share: number; loaded: number; total: number }) {
      barEl.style.visibility = 'visible';
      detail.style.visibility = 'visible';
      fill.style.transform = `scaleX(${p.share})`;
      detail.textContent =
        p.total > 0
          ? `Game cache from OpenRS2: ${p.loaded.toLocaleString('en-US')} of ${p.total.toLocaleString('en-US')} files (${Math.floor(p.share * 100)}%)`
          : 'Game cache from OpenRS2: connecting...';
    },
    hide() {
      el.classList.add('veiled');
      window.setTimeout(() => el.remove(), 600);
    },
  };
}

// A per-visit draw for the scenes' looks and choreography.
const SEED = (Math.random() * 0xffffffff) >>> 0;

async function start(target: Target, sourceId: SourceId, year: number): Promise<void> {
  const source = sourceOf(sourceId);
  const q =
    target.kind === 'player'
      ? new URLSearchParams({ rsn: target.name, source: sourceId, year: String(year) })
      : new URLSearchParams({ group: String(target.id), ...(target.name ? { gname: target.name } : {}), source: sourceId, year: String(year) });
  history.replaceState(null, '', `?${q}`);
  clear();
  dropStage();
  if (!music) {
    music = startMusic();
    dockMusic();
  }
  const ctl = new AbortController();
  const load = loader(target.kind === 'player' ? 'Adding up your year...' : "Adding up the group's year...");
  const page = h('div', 'recapStage');
  app.append(page);
  page.append(load.el);
  const typed = target.kind === 'player' ? target.name : (target.name ?? String(target.id));
  // Seen once to its last card: a later visit to the same recap opens on the summary, browsing.
  const seenKey = `recap.seen.${sourceId}.${target.kind === 'player' ? target.name.toLowerCase() : `g${target.id}`}.${year}`;
  const backToForm = () =>
    showForm(target.kind === 'player' ? { kind: 'player', name: typed, source: sourceId, year } : { kind: 'group', group: typed, source: sourceId, year });
  load.back.addEventListener('click', backToForm);
  teardown = () => ctl.abort();

  // The stage comes whenever this browser can draw it, and its frame boots while the tracker is asked; without
  // WebGL2, an empty ring, or a stage that fails or stalls, the recap simply runs without it.
  let story: Story | null = null;
  let begin: ((keep: boolean) => void) | null = null;
  if (canDrawStage()) {
    const own: Stage = new Stage(page, {
      onProgress: (p) => load.progress(p),
      onReady: () => begin?.(true),
      // Failed before the ring was sent: dropped now, the recap goes on without it.
      onFail: () => (begin ? begin(false) : stage === own && dropStage()),
      onBusy: (on) => story?.setBusy(on),
    });
    stage = own;
  }

  let recap: Recap;
  let onNew: () => void;
  let answered = false;
  const onProgress: OnProgress = (p) => !answered && load.asking(p);
  try {
    if (target.kind === 'player') {
      const data = await source.fetch(target.name, year, ctl.signal, onProgress);
      recap = buildRecap(data, source.name, SEED);
      onNew = () => showForm({ kind: 'player', name: data.name, source: data.source, year: data.year });
    } else {
      if (!source.group) throw new TrackerError('other', `${source.name} has no groups.`);
      const g = await source.group.fetch(target.id, year, target.name, ctl.signal, onProgress);
      recap = buildGroupRecap(g, source.name, SEED);
      onNew = () => showForm({ kind: 'group', group: target.name ?? g.name, source: g.source, year: g.year });
    }
  } catch (e) {
    if ((e as Error).name === 'AbortError' || ctl.signal.aborted) return;
    const msg = e instanceof TrackerError ? e.message : 'Something went wrong reading the tracker.';
    const extra =
      e instanceof TrackerError && e.kind === 'not-found' && target.kind === 'player'
        ? h('span', null, ' Look the name up on ', h('a', { href: source.profile(target.name), target: '_blank', rel: 'noopener' }, source.site), ' and have it tracked there first.')
        : null;
    const prefill: Prefill = { source: sourceId, year, error: h('span', null, msg, extra) };
    showForm(target.kind === 'player' ? { ...prefill, kind: 'player', name: typed } : { ...prefill, kind: 'group', group: typed });
    return;
  } finally {
    answered = true;
    load.asking(null);
  }
  if (ctl.signal.aborted) return;
  // Never awaited: the recap goes on whatever the counter does.
  void counter.count(target.kind, sourceId, target.kind === 'player' ? target.name : String(target.id), year);
  // The recaps made, first on the summary's panel.
  const summaryLead = (): Tile | null => {
    const t = counter.totals();
    return t ? { label: 'Recaps made', value: full(t.player + t.group), note: `${full(t.player)} players, ${full(t.group)} groups` } : null;
  };
  const unlisten = counter.listen(() => story?.refresh());

  if (stage && !recap.ring.length) dropStage();
  if (stage) {
    load.say(target.kind === 'player' ? 'Loading the bosses...' : 'Loading the stage...');
    const first = recap.cards.find((c) => !c.empty)?.rows?.[0]?.slot ?? recap.cards.find((c) => !c.empty)?.boss ?? recap.ring[0] ?? null;
    let begun = false;
    begin = (keep: boolean) => {
      if (begun) return;
      begun = true;
      if (!keep) {
        dropStage();
        story?.stop();
        story = playStory({ host: page, recap, stage: null, waiting: false, onNew, music: music?.control, seenKey, summaryLead });
      } else story?.release();
      page.classList.add('live');
      load.hide();
    };
    stage.setRing(recap.ring, first);
    story = playStory({ host: page, recap, stage, waiting: true, onNew, music: music?.control, seenKey, summaryLead });
  } else {
    story = playStory({ host: page, recap, stage: null, waiting: false, onNew, music: music?.control, seenKey, summaryLead });
    page.classList.add('live');
    load.hide();
  }
  teardown = () => {
    ctl.abort();
    unlisten();
    story?.stop();
  };
}

// ---- boot ---------------------------------------------------------------------------------------------------------

void counter.load();
const params = new URLSearchParams(location.search);
const rsn = params.get('rsn')?.trim();
const groupId = Number(params.get('group'));
const src = params.get('source') as SourceId | null;
const yr = Number(params.get('year'));
// A link naming a tracker no longer offered (TempleOSRS) opens on Wise Old Man.
const known = src ? (SOURCES.find((s) => s.id === src) ?? sourceOf('wom')) : undefined;
if (known && yr >= FIRST_YEAR && rsn && RSN.test(rsn)) void start({ kind: 'player', name: rsn }, known.id, yr);
else if (known?.group && yr >= FIRST_YEAR && Number.isInteger(groupId) && groupId > 0) {
  void start({ kind: 'group', id: groupId, name: params.get('gname')?.trim().slice(0, GROUP_MAX) || null }, known.id, yr);
} else showForm();
