// Tooltips for a chart's parts (month bars, calendar days). A tip is an extra: everything a card says is printed on
// it, the tip only adds detail. A mouse shows it on hover; a finger by a press, and it stays until a press elsewhere
// (a finger has no hover to end). The chart is one tab stop: focus shows its first part, the arrows walk the parts,
// Escape hides. One tip element for the page, fixed on <body>, placed from the part's screen box.
import { h } from './dom';

export interface TipContent {
  head: string;
  lines: string[];
}

const GAP = 6; // px between the tip and what it describes
const EDGE = 8; // px kept clear of the window's edges

let el: HTMLElement | null = null;
let owner: Element | null = null;

function tipEl(): HTMLElement {
  if (!el) {
    el = h('div', { class: 'tip', role: 'status', hidden: true });
    document.body.append(el);
  }
  return el;
}

/** Puts the tip away (a card change: the part it described is gone). */
export function hideTip(): void {
  owner = null;
  if (el) el.hidden = true;
}

function show(part: Element, c: TipContent): void {
  const t = tipEl();
  owner = part;
  t.replaceChildren(h('span', 'tipHead', c.head), ...c.lines.map((l) => h('span', null, l)));
  t.hidden = false;
  const r = part.getBoundingClientRect();
  const w = t.offsetWidth;
  const ht = t.offsetHeight;
  // Whole pixels: the pixel font smears on a half one.
  const left = Math.round(Math.min(window.innerWidth - EDGE - w, Math.max(EDGE, r.left + r.width / 2 - w / 2)));
  const above = r.top - GAP - ht;
  const top = Math.round(above >= EDGE ? above : Math.min(window.innerHeight - EDGE - ht, r.bottom + GAP));
  t.style.left = `${left}px`;
  t.style.top = `${top}px`;
}

/**
 * Tips over `parts` of the chart `group`. contentAt(i) -> the tip of part i (null: none). step(key, i) -> the part an
 * arrow key moves to (default: Left / Up back one, Right / Down on one).
 */
export function tips(
  group: Element,
  parts: Element[],
  contentAt: (i: number) => TipContent | null,
  step?: (key: string, i: number) => number | undefined,
): void {
  let at: number | null = null;
  const put = (i: number | null) => {
    at = i;
    const c = i === null ? null : contentAt(i);
    if (i === null || !c) {
      if (owner && parts.includes(owner)) hideTip();
      return;
    }
    parts.forEach((p, j) => p.classList.toggle('tipOn', j === i));
    show(parts[i]!, c);
  };
  const clear = () => {
    parts.forEach((p) => p.classList.remove('tipOn'));
    put(null);
  };
  group.setAttribute('tabindex', '0');
  parts.forEach((p, i) => p.addEventListener('pointerenter', () => put(i)));
  group.addEventListener('pointerleave', (e) => (e as PointerEvent).pointerType === 'mouse' && clear());
  group.addEventListener('focus', () => at === null && put(0));
  group.addEventListener('blur', clear);
  group.addEventListener('keydown', (e) => {
    const k = (e as KeyboardEvent).key;
    if (k === 'Escape') {
      if (at === null) return;
      e.stopPropagation();
      clear();
      return;
    }
    const from = at ?? 0;
    const next = step
      ? step(k, from)
      : ({ ArrowLeft: from - 1, ArrowUp: from - 1, ArrowRight: from + 1, ArrowDown: from + 1, Home: 0, End: parts.length - 1 } as Record<string, number>)[k];
    if (next === undefined) return;
    e.preventDefault();
    e.stopPropagation(); // the page's own arrows move through the card
    put(Math.max(0, Math.min(parts.length - 1, next)));
  });
  listenAway();
}

// A press anywhere else puts a finger's tip away (one listener for the page).
let away = false;
function listenAway(): void {
  if (away) return;
  away = true;
  document.addEventListener(
    'pointerdown',
    (e) => {
      if (!owner || e.pointerType === 'mouse' || owner.contains(e.target as Node)) return;
      owner.classList.remove('tipOn');
      hideTip();
    },
    true,
  );
}
