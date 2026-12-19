// The 3D stage: the OSRS Boss Simulator's stage embed (its docs/embed.md) in a frame behind the recap. The frame is
// the simulator page on the SAME origin (GitHub Pages: /osrs-recap and /osrs-boss-simulator), so it reads and fills
// the one game cache store the simulator keeps (IndexedDB is per origin): a visitor who has used the simulator
// downloads nothing again, and the recap's downloads serve the simulator later.
import { onceStart, type Scene } from './scenes/scenes.js';

export const SIM_URL: string = import.meta.env.VITE_SIM_URL ?? '../osrs-boss-simulator/';

/** What the stage should show: one boss (solo, swapped in place), or the scene alone (empty). */
export interface StageState {
  target: string | null;
  scene: Scene | null;
  empty: boolean;
}

export interface StageEvents {
  onProgress?(p: { share: number; loaded: number; total: number }): void;
  onReady?(): void;
  onFail?(): void;
  /** A swap or scene is still loading (sim:loading): the card's clock waits. */
  onBusy?(on: boolean): void;
}

export function canDrawStage(): boolean {
  try {
    const cv = document.createElement('canvas');
    const gl = cv.getContext('webgl2');
    (gl?.getExtension('WEBGL_lose_context') as { loseContext(): void } | null)?.loseContext();
    return !!gl;
  } catch {
    return false;
  }
}

// A frame that loads nothing for this long before it is ready is dropped (the recap goes on without it).
const STALL_MS = 60000;

const seen = (c: string): boolean => !/^(transparent|rgba\([^)]*,\s*0\))$/.test(c);
// What always paints where it is: controls, pictures and the page's own widgets.
const PAINTED = [
  'a, button, input, select, textarea, label, img, svg, canvas, video, iframe',
  '[role="button"], [role="dialog"], [role="tab"], [role="slider"], [role="option"], [role="listbox"], [role="menu"]',
].join(', ');
const POLL_MS = 5000;

interface Sent {
  target: string | null;
  key: string;
  empty: boolean;
}

/** One simulator frame and what it was told. */
interface Link {
  frame: HTMLIFrameElement;
  ring: { bosses: string[]; front: string | null } | null;
  linked: boolean;
  ready: boolean;
  /** The slots the sim stood on its ring (sim:ready). */
  roster: string[] | null;
  sent: Sent | null;
}

// fit=front: each boss framed on its own; arena=1: a boss stands in its own fight's arena; preload=1: ready waits
// for the opening scene; wait=1: the sim boots and warms its cache, then waits for the ring (sim:ring), so the frame
// loads while the tracker is asked.
const QUERY = 'embed=stage&fit=front&preload=1&solo=1&arena=1&wait=1';
// A frame grown for a boss off the ring that is not ready by then is dropped.
const GROW_MS = 60000;

function newLink(): Link {
  const f = document.createElement('iframe');
  f.className = 'stageFrame';
  f.title = 'Boss stage';
  f.tabIndex = -1;
  // Stacked: a growing frame sits under the shown one (style.css .stageFrame sizes it).
  f.style.position = 'absolute';
  f.style.inset = '0';
  f.src = `${SIM_URL}?${QUERY}`;
  return { frame: f, ring: null, linked: false, ready: false, roster: null, sent: null };
}

export class Stage {
  readonly root: HTMLDivElement;
  private readonly host: HTMLElement;
  private live: Link;
  // The sim's ring is fixed once sent, so a boss off it comes in a second frame booted under the shown one with the
  // ring plus that boss; it replaces the shown frame once ready (the old stage stays drawn until then).
  private next: Link | null = null;
  private growTimer = 0;
  private readonly failed = new Set<string>();
  private liveBusy = false;
  private want: StageState | null = null;
  private edges = { top: 0, bottom: 0 };
  private tallOn: boolean | null = null;
  private best = { share: 0, loaded: 0, total: 0 };
  private heard = false;
  private idle = 0;
  private readonly runs = new Map<string, number>();
  private poll = 0;
  private readonly onMessage = (e: MessageEvent) => this.heardMessage(e);
  private readonly onVisible = () => this.postAll({ type: 'sim:hold', on: document.hidden });
  private readonly onClick = (e: MouseEvent) => this.forwardClick(e);
  private readonly onContext = (e: MouseEvent) => this.forwardMenu(e);
  private readonly onPress = (e: PointerEvent) => (this.touchPress = e.pointerType === 'touch');
  private readonly onMenuMove = (e: PointerEvent) => this.post({ type: 'sim:pointer', ...this.share(e) });
  private readonly onMenuDown = (e: PointerEvent) => e.button === 0 && this.post({ type: 'sim:pointer', down: true, ...this.share(e) });
  private readonly onMenuWheel = () => this.post({ type: 'sim:menu', close: true });
  private menuOpen = false;
  private touchPress = false;

  constructor(
    host: HTMLElement,
    private readonly events: StageEvents = {},
  ) {
    this.root = document.createElement('div');
    this.root.className = 'stage3d';
    this.root.setAttribute('aria-hidden', 'true');
    this.live = newLink();
    this.root.append(this.live.frame);
    host.append(this.root);
    this.host = host;
    window.addEventListener('message', this.onMessage);
    document.addEventListener('click', this.onClick);
    document.addEventListener('contextmenu', this.onContext);
    window.addEventListener('pointerdown', this.onPress, { capture: true, passive: true });
    document.addEventListener('visibilitychange', this.onVisible);
  }

  /** The bosses to stand on the ring and the one in front; the stall clock starts here (the wait is not a stall). */
  setRing(bosses: string[], front: string | null): void {
    if (this.live.ring) return;
    this.live.ring = { bosses, front: front ?? bosses[0] ?? null };
    this.post({ type: 'sim:ring', ...this.live.ring });
    this.flush(this.live);
    this.poll = window.setInterval(() => this.stallCheck(), POLL_MS);
  }

  private post(msg: object, link: Link = this.live): void {
    if (link.linked) link.frame.contentWindow?.postMessage(msg, window.location.origin);
  }

  /** To the shown frame and a growing one: page-wide state (insets, tall, hold). */
  private postAll(msg: object): void {
    this.post(msg);
    if (this.next) this.post(msg, this.next);
  }

  /** A point of the page as shares of the frame, or null off it. */
  private share(e: MouseEvent): { x: number; y: number } | null {
    const r = this.live.frame.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    return x >= 0 && x <= 1 && y >= 0 && y <= 1 ? { x, y } : null;
  }

  // The stage shows through at the event's point: the frame takes no pointer events, so the target is the page
  // element under the pointer, and the stage shows unless it or an ancestor below the frame's own ancestor paints
  // there (a control or picture, text, a fill, a border, a shadow or a blur). A see-through (opacity 0) element hides
  // what it and everything in it paint.
  private overStage(e: MouseEvent): boolean {
    const target = e.target as Element | null;
    if (!target) return false;
    const range = document.createRange();
    const at = (r: DOMRect) => e.clientX >= r.left && e.clientX < r.right && e.clientY >= r.top && e.clientY < r.bottom;
    let covered = false;
    for (let el: Element | null = target; el && !el.contains(this.live.frame); el = el.parentElement) {
      const s = getComputedStyle(el);
      if (s.opacity === '0') {
        covered = false;
        continue;
      }
      if (covered) continue;
      if (el.matches(PAINTED)) covered = true;
      else if (
        seen(s.backgroundColor) || s.backgroundImage !== 'none' || s.boxShadow !== 'none'
        || (s.backdropFilter && s.backdropFilter !== 'none')
        || (['Top', 'Right', 'Bottom', 'Left'] as const).some((k) => parseFloat(s[`border${k}Width`]) > 0 && s[`border${k}Style`] !== 'none' && seen(s[`border${k}Color`]))
      ) covered = at(el.getBoundingClientRect());
      for (const n of covered ? [] : Array.from(el.childNodes)) {
        if (n.nodeType !== Node.TEXT_NODE || !n.textContent?.trim()) continue;
        range.selectNodeContents(n);
        if (Array.from(range.getClientRects()).some(at)) covered = true;
      }
    }
    return !covered;
  }

  // A left click where the stage shows through walks the scene's player (the simulator's docs/embed.md "Click to
  // walk"); with the right-click menu open the press is the menu's (onMenuDown).
  private forwardClick(e: MouseEvent): void {
    if (!this.live.ready || this.menuOpen || e.button !== 0 || !this.overStage(e)) return;
    const p = this.share(e);
    if (p) this.post({ type: 'sim:click', ...p });
  }

  // A right click where the stage shows through opens the sim's game menu there (docs/embed.md "Right-click menu").
  // The frame takes no pointer events, so while the menu is open the moves and presses go to it as shares of the
  // frame, and a wheel closes it. Never on a touch press (a long press is the browser's own).
  private forwardMenu(e: MouseEvent): void {
    if (!this.live.ready || this.touchPress || !this.overStage(e)) return;
    const p = this.share(e);
    if (!p) return;
    e.preventDefault();
    this.post({ type: 'sim:menu', ...p });
  }

  private menuListen(on: boolean): void {
    if (on === this.menuOpen) return;
    this.menuOpen = on;
    const fn = on ? window.addEventListener : window.removeEventListener;
    fn('pointermove', this.onMenuMove, { passive: true } as AddEventListenerOptions);
    fn('pointerdown', this.onMenuDown, { passive: true } as AddEventListenerOptions);
    fn('wheel', this.onMenuWheel, { passive: true } as AddEventListenerOptions);
  }

  private stallCheck(): void {
    if (this.live.ready || document.hidden) return;
    let moved = this.heard;
    this.heard = false;
    try {
      const perf = this.live.frame.contentWindow?.performance;
      if (perf) {
        moved = moved || perf.getEntriesByType('resource').length > 0;
        perf.clearResourceTimings();
      }
    } catch {
      moved = true;
    }
    this.idle = moved ? 0 : this.idle + POLL_MS;
    if (this.idle >= STALL_MS) this.fail();
  }

  private fail(): void {
    if (this.live.ready) return;
    window.clearInterval(this.poll);
    this.events.onFail?.();
  }

  private heardMessage(e: MessageEvent): void {
    if (this.next && e.source === this.next.frame.contentWindow) return this.heardNext(e);
    if (e.source !== this.live.frame.contentWindow) return;
    const m = (e.data ?? {}) as { type?: string; loaded?: number; total?: number; bosses?: unknown; on?: boolean; open?: boolean };
    switch (m.type) {
      case 'sim:hello':
        this.live.linked = true;
        this.live.sent = null;
        if (this.live.ring) this.post({ type: 'sim:ring', ...this.live.ring });
        this.flush(this.live);
        break;
      case 'sim:progress': {
        this.heard = true;
        // The bar shows the ring's load only, not the warm-up before it.
        if (!this.live.ring) break;
        const loaded = m.loaded ?? 0;
        const total = m.total ?? 0;
        if (total > 0) {
          this.best = {
            share: Math.max(this.best.share, Math.min(1, loaded / total)),
            loaded: Math.max(this.best.loaded, loaded),
            total: Math.max(this.best.total, total),
          };
          this.events.onProgress?.(this.best);
        }
        break;
      }
      case 'sim:menu':
        this.menuListen(!!m.open);
        break;
      case 'sim:loading':
        this.liveBusy = !!m.on;
        this.busy();
        break;
      case 'sim:error':
        this.fail();
        break;
      case 'sim:ready':
        // The slots the sim really stood on the ring (an npc it could not draw is dropped).
        this.live.roster = Array.isArray(m.bosses) ? m.bosses.filter((b): b is string => typeof b === 'string') : null;
        this.live.ready = true;
        window.clearInterval(this.poll);
        this.root.classList.add('live');
        this.events.onProgress?.({ ...this.best, share: 1 });
        this.events.onReady?.();
        break;
    }
  }

  /** A growing frame: linked and told the ring and the state; once ready it replaces the shown one. */
  private heardNext(e: MessageEvent): void {
    const n = this.next!;
    const m = (e.data ?? {}) as { type?: string; bosses?: unknown };
    if (m.type === 'sim:hello') {
      n.linked = true;
      n.sent = null;
      this.post({ type: 'sim:ring', ...n.ring! }, n);
      this.flush(n);
    } else if (m.type === 'sim:error') this.dropNext(true);
    else if (m.type === 'sim:ready') {
      n.roster = Array.isArray(m.bosses) ? m.bosses.filter((b): b is string => typeof b === 'string') : [];
      n.ready = true;
      if (!n.roster.includes(n.ring!.front!)) return this.dropNext(true);
      this.swapIn(n);
    }
  }

  private busy(): void {
    this.events.onBusy?.(this.liveBusy || !!this.next);
  }

  /** Boots a frame with the shown ring plus `slot` in front (a growing one that lacks it starts over). */
  private grow(slot: string): void {
    if (this.next?.ring!.bosses.includes(slot)) return;
    const base = this.next?.ring!.bosses ?? this.live.roster ?? this.live.ring?.bosses ?? [];
    this.dropNext(false);
    const n = newLink();
    n.ring = { bosses: [...base.filter((b) => b !== slot), slot], front: slot };
    this.next = n;
    // Under the shown frame (earlier in the root): drawn, but out of sight until it takes over.
    this.root.prepend(n.frame);
    this.growTimer = window.setTimeout(() => this.dropNext(true), GROW_MS);
    this.busy();
  }

  /** Drops the growing frame; `failed`: its boss is never asked for again. */
  private dropNext(failed: boolean): void {
    const n = this.next;
    if (!n) return;
    window.clearTimeout(this.growTimer);
    this.next = null;
    if (failed && n.ring?.front) this.failed.add(n.ring.front);
    n.frame.remove();
    this.busy();
    // The shown frame takes the state again (its boss, or the scene with the boss it has).
    if (failed) this.flush(this.live);
  }

  /** The grown frame becomes the shown one; the old one fades out above it and goes. */
  private swapIn(n: Link): void {
    window.clearTimeout(this.growTimer);
    const old = this.live;
    this.live = n;
    this.next = null;
    this.liveBusy = false;
    this.menuListen(false);
    old.frame.style.transition = 'opacity 500ms ease';
    old.frame.style.opacity = '0';
    window.setTimeout(() => old.frame.remove(), 600);
    this.busy();
    this.flush(n);
  }

  /** Whether a slot is on the shown stage's ring (null before the stage says which it kept). */
  has(id: string | null): boolean {
    return !!id && (!this.live.roster || this.live.roster.includes(id));
  }

  /** Whether a slot can be asked for: on the ring, or brought in on demand (unless that failed). */
  canShow(id: string | null): boolean {
    return !!id && (this.has(id) || !this.failed.has(id));
  }

  set(state: StageState): void {
    this.want = state;
    const t = state.target;
    // A boss off the shown ring: the shown stage stays as it is while a frame with that boss boots.
    if (t && this.live.ready && !this.has(t) && !this.failed.has(t)) {
      this.grow(t);
      this.flush(this.next!);
      return;
    }
    this.dropNext(false);
    this.flush(this.live);
  }

  /** Warm the next scene of a rotation, so its swap is at once. */
  preload(scene: Scene | null): void {
    if (this.live.ready && scene) this.post({ type: 'sim:preload', scenes: [scene] });
  }

  /** CSS px of the frame the page covers at its foot (and head), so the scene is fitted in the rest. */
  inset(edges: { top: number; bottom: number }): void {
    if (edges.top === this.edges.top && edges.bottom === this.edges.bottom) return;
    this.edges = edges;
    this.postAll({ type: 'sim:inset', left: 0, right: 0, ...edges });
  }

  /** A narrow, tall stage: the sim frames scenes for it. */
  tall(on: boolean): void {
    if (on === this.tallOn) return;
    this.tallOn = on;
    this.postAll({ type: 'sim:tall', on });
  }

  // The state in the page's order: into an empty card, empty on first, then the scene and the select (moved while
  // nothing is drawn); out of one, the select and the scene, then empty off. Only what changed is posted.
  private flush(link: Link): void {
    if (!link.linked || !this.want || !link.ring) return;
    const post = (msg: object) => this.post(msg, link);
    const w = this.want;
    const prev = link.sent;
    const key = w.scene ? JSON.stringify(w.scene) : '';
    if (!prev) {
      post({ type: 'sim:solo', on: true });
      post({ type: 'sim:inset', left: 0, right: 0, ...this.edges });
      if (this.tallOn !== null) post({ type: 'sim:tall', on: this.tallOn });
      post({ type: 'sim:hold', on: document.hidden });
    }
    // Every change after the first is a fade swap: the shown stage stays until all of the next is loaded, then
    // dissolves into it (the simulator's docs/embed.md "Fade swap"), never an empty or dark stage between cards.
    const fade = !!prev;
    const on = (id: string) => !link.roster || link.roster.includes(id);
    const target = w.target && on(w.target) ? w.target : null;
    const select = () => {
      if (target && target !== prev?.target) post({ type: 'sim:select', id: target, ...(fade ? { swap: 'fade' } : {}) });
    };
    const scene = () => {
      if (prev && key === prev.key) return;
      // A play-once scene resumes where its own clock has it, never from tick 0 again.
      const next = w.scene ? onceStart(this.runs, key, w.scene) : null;
      post({ type: 'sim:scene', scene: next, ...(fade ? { swap: 'fade' } : {}) });
    };
    const empty = () => {
      if (!prev || w.empty !== prev.empty) post({ type: 'sim:empty', on: w.empty, ...(fade ? { swap: 'fade' } : {}) });
    };
    if (fade) {
      // The fade empty first, so the select and the scene wait for it and go under one copy.
      empty();
      select();
      scene();
    } else if (w.empty) {
      empty();
      scene();
      select();
    } else {
      select();
      scene();
      empty();
    }
    // The handshake preload=1 waits for, after the opening scene so its load is counted.
    if (!prev) post({ type: 'sim:preload', scenes: [] });
    link.sent = { target: target ?? prev?.target ?? null, key, empty: w.empty };
  }

  destroy(): void {
    window.clearInterval(this.poll);
    this.dropNext(false);
    window.removeEventListener('message', this.onMessage);
    document.removeEventListener('visibilitychange', this.onVisible);
    document.removeEventListener('click', this.onClick);
    document.removeEventListener('contextmenu', this.onContext);
    window.removeEventListener('pointerdown', this.onPress, { capture: true });
    this.menuListen(false);
    this.root.remove();
  }
}
