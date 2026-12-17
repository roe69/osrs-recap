// Pixel fonts are crisp only when each glyph run starts on a whole device pixel. Centring (flex, grid, text-align,
// margin auto) puts a run on a half pixel whenever the space left over is odd, and the text is then smoothed. This
// nudges every element that holds text by the fraction its first run is off (the `translate` property, so CSS
// transforms and their animations are untouched), parents first. It runs once the page is quiet: after a change to
// the DOM, a resize or an animation's end, never in the middle of one.

const QUIET_MS = 80;
const OBSERVE: MutationObserverInit = { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['hidden', 'class'] };

/** The element a text node's nudge goes on: `translate` does not apply to inline boxes. */
function holder(t: Text): HTMLElement | null {
  let el = t.parentElement;
  while (el && getComputedStyle(el).display === 'inline') el = el.parentElement;
  return el;
}

function targets(root: HTMLElement): HTMLElement[] {
  const out = new Set<HTMLElement>();
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => ((n.nodeValue ?? '').trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT),
  });
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    const el = holder(n as Text);
    if (el && !el.closest('svg, .countShown')) out.add(el);
  }
  // Text inputs and buttons draw their own text.
  root.querySelectorAll<HTMLElement>('input').forEach((i) => out.add(i));
  // Document order puts each parent before its children.
  return [...out].sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
}

function firstRun(el: HTMLElement): DOMRect | null {
  if (el instanceof HTMLInputElement) return el.getBoundingClientRect();
  for (const n of el.childNodes) {
    if (n.nodeType === Node.TEXT_NODE && (n.nodeValue ?? '').trim()) {
      const r = document.createRange();
      r.selectNodeContents(n);
      return r.getClientRects()[0] ?? null;
    }
  }
  // Text in an inline child: its first run.
  const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    if ((n.nodeValue ?? '').trim() && holder(n as Text) === el) {
      const r = document.createRange();
      r.selectNodeContents(n);
      return r.getClientRects()[0] ?? null;
    }
  }
  return null;
}

/** Puts every text run under `root` on whole device pixels. */
export function snapText(root: HTMLElement): void {
  const dpr = window.devicePixelRatio || 1;
  const off = (v: number) => Math.round(v * dpr) / dpr - v;
  for (const el of targets(root)) {
    el.style.translate = '';
    const r = firstRun(el);
    if (!r || !r.width) continue;
    const dx = off(r.left);
    const dy = off(r.top);
    if (Math.abs(dx) > 0.01 || Math.abs(dy) > 0.01) el.style.translate = `${dx.toFixed(3)}px ${dy.toFixed(3)}px`;
  }
}

/** Keeps `root`'s text snapped while the page changes under it. */
export function keepSnapped(root: HTMLElement): () => void {
  let t = 0;
  const later = () => {
    window.clearTimeout(t);
    t = window.setTimeout(run, QUIET_MS);
  };
  // An entrance (fade, slide, grow) still moving boxes: wait for its end. Endless loops and the long panel wash
  // never move text.
  const moving = () =>
    root.getAnimations({ subtree: true }).some((a) => {
      const name = (a as CSSAnimation).animationName;
      if (!name || name === 'rvFill' || name === 'rvSpin') return false;
      return a.playState === 'running' || a.pending;
    });
  const run = () => {
    if (moving()) {
      later();
      return;
    }
    obs.disconnect();
    snapText(root);
    obs.observe(root, OBSERVE);
  };
  const obs = new MutationObserver(later);
  root.addEventListener('animationend', later);
  window.addEventListener('resize', later);
  obs.observe(root, OBSERVE);
  later();
  return () => {
    window.clearTimeout(t);
    obs.disconnect();
    root.removeEventListener('animationend', later);
    window.removeEventListener('resize', later);
  };
}
