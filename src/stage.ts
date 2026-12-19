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

export class Stage {
  readonly root: HTMLDivElement;
  private readonly frame: HTMLIFrameElement;
  private readonly host: HTMLElement;
  private linked = false;
  private ready = false;
  private roster: string[] | null = null;
  private want: StageState | null = null;
  private sent: Sent | null = null;
  private edges = { top: 0, bottom: 0 };
  private tallOn: boolean | null = null;
  private best = { share: 0, loaded: 0, total: 0 };
  private heard = false;
  private idle = 0;
  private readonly runs = new Map<string, number>();
  private poll = 0;
  private ring: { bosses: string[]; front: string | null } | null = null;
  private readonly onMessage = (e: MessageEvent) => this.heardMessage(e);
  private readonly onVisible = () => this.post({ type: 'sim:hold', on: document.hidden });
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
    const f = document.createElement('iframe');
    f.className = 'stageFrame';
    f.title = 'Boss stage';
    f.tabIndex = -1;
    // fit=front: each boss framed on its own; arena=1: a boss stands in its own fight's arena; preload=1: ready waits
    // for the opening scene; wait=1: the sim boots and warms its cache, then waits for the ring (sim:ring, setRing),
    // so the frame loads while the tracker is asked.
    const q = 'embed=stage&fit=front&preload=1&solo=1&arena=1&wait=1';
    f.src = `${SIM_URL}?${q}`;
    this.root.append(f);
    host.append(this.root);
    this.frame = f;
    this.host = host;
    window.addEventListener('message', this.onMessage);
    document.addEventListener('click', this.onClick);
    document.addEventListener('contextmenu', this.onContext);
    window.addEventListener('pointerdown', this.onPress, { capture: true, passive: true });
    document.addEventListener('visibilitychange', this.onVisible);
  }

  /** The bosses to stand on the ring and the one in front; the stall clock starts here (the wait is not a stall). */
  setRing(bosses: string[], front: string | null): void {
    if (this.ring) return;
    this.ring = { bosses, front: front ?? bosses[0] ?? null };
    this.post({ type: 'sim:ring', ...this.ring });
    this.flush();
    this.poll = window.setInterval(() => this.stallCheck(), POLL_MS);
  }

  private post(msg: object): void {
    if (this.linked) this.frame.contentWindow?.postMessage(msg, window.location.origin);
  }

  /** A point of the page as shares of the frame, or null off it. */
  private share(e: MouseEvent): { x: number; y: number } | null {
    const r = this.frame.getBoundingClientRect();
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
    for (let el: Element | null = target; el && !el.contains(this.frame); el = el.parentElement) {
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
    if (!this.ready || this.menuOpen || e.button !== 0 || !this.overStage(e)) return;
    const p = this.share(e);
    if (p) this.post({ type: 'sim:click', ...p });
  }

  // A right click where the stage shows through opens the sim's game menu there (docs/embed.md "Right-click menu").
  // The frame takes no pointer events, so while the menu is open the moves and presses go to it as shares of the
  // frame, and a wheel closes it. Never on a touch press (a long press is the browser's own).
  private forwardMenu(e: MouseEvent): void {
    if (!this.ready || this.touchPress || !this.overStage(e)) return;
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
    if (this.ready || document.hidden) return;
    let moved = this.heard;
    this.heard = false;
    try {
      const perf = this.frame.contentWindow?.performance;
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
    if (this.ready) return;
    window.clearInterval(this.poll);
    this.events.onFail?.();
  }

  private heardMessage(e: MessageEvent): void {
    if (e.source !== this.frame.contentWindow) return;
    const m = (e.data ?? {}) as { type?: string; loaded?: number; total?: number; bosses?: unknown; on?: boolean; open?: boolean };
    switch (m.type) {
      case 'sim:hello':
        this.linked = true;
        this.sent = null;
        if (this.ring) this.post({ type: 'sim:ring', ...this.ring });
        this.flush();
        break;
      case 'sim:progress': {
        this.heard = true;
        // The bar shows the ring's load only, not the warm-up before it.
        if (!this.ring) break;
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
        this.events.onBusy?.(!!m.on);
        break;
      case 'sim:error':
        this.fail();
        break;
      case 'sim:ready':
        // The slots the sim really stood on the ring (an npc it could not draw is dropped).
        this.roster = Array.isArray(m.bosses) ? m.bosses.filter((b): b is string => typeof b === 'string') : null;
        this.ready = true;
        window.clearInterval(this.poll);
        this.root.classList.add('live');
        this.events.onProgress?.({ ...this.best, share: 1 });
        this.events.onReady?.();
        break;
    }
  }

  /** Whether a slot can be brought to the front (null before the stage says which it kept). */
  has(id: string | null): boolean {
    return !!id && (!this.roster || this.roster.includes(id));
  }

  set(state: StageState): void {
    this.want = state;
    this.flush();
  }

  /** Warm the next scene of a rotation, so its swap is at once. */
  preload(scene: Scene | null): void {
    if (this.ready && scene) this.post({ type: 'sim:preload', scenes: [scene] });
  }

  /** CSS px of the frame the page covers at its foot (and head), so the scene is fitted in the rest. */
  inset(edges: { top: number; bottom: number }): void {
    if (edges.top === this.edges.top && edges.bottom === this.edges.bottom) return;
    this.edges = edges;
    this.post({ type: 'sim:inset', left: 0, right: 0, ...edges });
  }

  /** A narrow, tall stage: the sim frames scenes for it. */
  tall(on: boolean): void {
    if (on === this.tallOn) return;
    this.tallOn = on;
    this.post({ type: 'sim:tall', on });
  }

  // The state in the page's order: into an empty card, empty on first, then the scene and the select (moved while
  // nothing is drawn); out of one, the select and the scene, then empty off. Only what changed is posted.
  private flush(): void {
    if (!this.linked || !this.want || !this.ring) return;
    const w = this.want;
    const prev = this.sent;
    const key = w.scene ? JSON.stringify(w.scene) : '';
    if (!prev) {
      this.post({ type: 'sim:solo', on: true });
      this.post({ type: 'sim:inset', left: 0, right: 0, ...this.edges });
      if (this.tallOn !== null) this.post({ type: 'sim:tall', on: this.tallOn });
      this.post({ type: 'sim:hold', on: document.hidden });
    }
    // Every change after the first is a fade swap: the shown stage stays until all of the next is loaded, then
    // dissolves into it (the simulator's docs/embed.md "Fade swap"), never an empty or dark stage between cards.
    const fade = !!prev;
    const target = w.target && this.has(w.target) ? w.target : null;
    const select = () => {
      if (target && target !== prev?.target) this.post({ type: 'sim:select', id: target, ...(fade ? { swap: 'fade' } : {}) });
    };
    const scene = () => {
      if (prev && key === prev.key) return;
      // A play-once scene resumes where its own clock has it, never from tick 0 again.
      const next = w.scene ? onceStart(this.runs, key, w.scene) : null;
      this.post({ type: 'sim:scene', scene: next, ...(fade ? { swap: 'fade' } : {}) });
    };
    const empty = () => {
      if (!prev || w.empty !== prev.empty) this.post({ type: 'sim:empty', on: w.empty, ...(fade ? { swap: 'fade' } : {}) });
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
    if (!prev) this.post({ type: 'sim:preload', scenes: [] });
    this.sent = { target: target ?? prev?.target ?? null, key, empty: w.empty };
  }

  destroy(): void {
    window.clearInterval(this.poll);
    window.removeEventListener('message', this.onMessage);
    document.removeEventListener('visibilitychange', this.onVisible);
    document.removeEventListener('click', this.onClick);
    document.removeEventListener('contextmenu', this.onContext);
    window.removeEventListener('pointerdown', this.onPress, { capture: true });
    this.menuListen(false);
    this.root.remove();
  }
}
