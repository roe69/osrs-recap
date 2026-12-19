// A dropdown drawn by the page itself: the list opens right under its button in every browser and embedded view
// (a native <select> popup is placed by the host and lands in odd spots inside some embedded browsers).
import { h } from './dom';

export interface Choice<T extends string> {
  value: T;
  label: string;
  hint?: string;
}

/** Space kept between the open list and the window's edges, and between the list and its button. */
const EDGE = 8;
const GAP = 6;

export function dropdown<T extends string>(
  id: string,
  choices: Choice<T>[],
  value: T,
  onChange: (v: T) => void,
  // split: how many leading choices are a different kind (as listed / shuffle); a hairline follows them. A list
  // splits at each of its indices.
  // heads: a section heading (not a choice) shown above the choice at that index, after its hairline.
  opts: { up?: boolean; label?: string; split?: number | number[]; heads?: Record<number, string> } = {},
): { el: HTMLElement; value: () => T } {
  let current = value;
  let active = Math.max(0, choices.findIndex((c) => c.value === value));
  let typed = '';
  let typedAt = 0;
  const labelOf = (v: T) => choices.find((c) => c.value === v)?.label ?? v;
  const text = h('span', 'dd-value', labelOf(current));
  const button = h(
    'button',
    { type: 'button', id, class: 'input dd-button', 'aria-haspopup': 'listbox', 'aria-expanded': 'false', 'aria-label': opts.label, title: opts.label },
    text,
    h('span', { class: 'dd-chevron', 'aria-hidden': 'true' }),
  );
  const list = h('ul', { class: 'dd-list', role: 'listbox', tabIndex: -1, hidden: true });
  const splits = ([] as (number | undefined)[]).concat(opts.split);
  const labels = choices.map((c) => h('span', 'dd-label', c.label));
  const items = choices.map((c, i) =>
    h(
      'li',
      {
        role: 'option', class: i > 0 && splits.includes(i) ? 'dd-item dd-split' : 'dd-item', id: `${id}-o${i}`,
        onmousedown: (e: Event) => e.preventDefault(),
        onclick: () => pick(i),
        onmousemove: () => { if (active !== i) mark(i, false); },
      },
      h('span', { class: 'dd-check', 'aria-hidden': 'true' }),
      labels[i]!,
      c.hint ? h('span', 'dd-hint', c.hint) : null,
    ),
  );
  items.forEach((it, i) => {
    const head = opts.heads?.[i];
    if (head) {
      // The heading takes the item's hairline; the item itself sits right under it.
      const split = it.classList.contains('dd-split');
      it.classList.remove('dd-split');
      list.append(h('li', { class: split ? 'dd-head dd-split' : 'dd-head', role: 'presentation', 'aria-hidden': 'true' }, head));
    }
    list.append(it);
  });
  const root = h('div', opts.up ? 'dd dd-up' : 'dd', button, list);

  /** Scrolls the list only (never the page) so item i shows; centre puts it mid-list. */
  function reveal(i: number, centre: boolean): void {
    const it = items[i];
    if (!it) return;
    const top = it.offsetTop;
    const bottom = top + it.offsetHeight;
    const view = list.clientHeight;
    if (centre) list.scrollTop = Math.max(0, Math.round(top - (view - it.offsetHeight) / 2));
    else if (top < list.scrollTop + 4) list.scrollTop = top - 4;
    else if (bottom > list.scrollTop + view - 4) list.scrollTop = bottom - view + 4;
  }
  function mark(i: number, scroll = true): void {
    active = i;
    items.forEach((it, j) => it.classList.toggle('active', j === i));
    list.setAttribute('aria-activedescendant', `${id}-o${i}`);
    if (scroll) reveal(i, false);
  }
  /** Sizes and places the open list: inside the window, max height = the room on its side of the button. */
  function place(): void {
    const doc = document.documentElement;
    const b = button.getBoundingClientRect();
    const room = opts.up ? b.top - GAP - EDGE : doc.clientHeight - b.bottom - GAP - EDGE;
    list.style.maxHeight = `${Math.max(96, Math.floor(Math.min(opts.up ? 360 : 280, room)))}px`;
    list.style.maxWidth = `${Math.max(0, doc.clientWidth - 2 * EDGE)}px`;
    list.style.left = '0px';
    const r = list.getBoundingClientRect();
    let shift = Math.min(0, doc.clientWidth - EDGE - r.right);
    if (r.left + shift < EDGE) shift = EDGE - r.left;
    // Whole pixels: pixel text on a half pixel is smoothed.
    list.style.left = `${Math.round(shift)}px`;
    // A label cut short (window narrower than the longest one) shows in full on hover.
    labels.forEach((l, i) => {
      if (l.scrollWidth > l.clientWidth) l.title = choices[i]!.label;
      else l.removeAttribute('title');
    });
  }
  function open(): void {
    if (!list.hidden) return;
    list.hidden = false;
    button.setAttribute('aria-expanded', 'true');
    items.forEach((it, j) => it.setAttribute('aria-selected', choices[j]!.value === current ? 'true' : 'false'));
    place();
    const at = Math.max(0, choices.findIndex((c) => c.value === current));
    mark(at, false);
    reveal(at, true);
    document.addEventListener('pointerdown', outside, true);
    window.addEventListener('resize', close);
  }
  function close(): void {
    if (list.hidden) return;
    list.hidden = true;
    button.setAttribute('aria-expanded', 'false');
    document.removeEventListener('pointerdown', outside, true);
    window.removeEventListener('resize', close);
  }
  function outside(e: Event): void {
    if (!root.contains(e.target as Node)) close();
  }
  function pick(i: number): void {
    const c = choices[i];
    if (!c) return;
    current = c.value;
    text.textContent = c.label;
    close();
    button.focus();
    onChange(current);
  }
  /** Type-ahead: the next choice starting with the typed text (one letter again cycles through that letter). */
  function seek(ch: string): void {
    const now = performance.now();
    typed = now - typedAt > 700 ? ch : typed + ch;
    typedAt = now;
    const t = typed.toLowerCase();
    const q = [...t].every((x) => x === t[0]) ? t[0]! : t;
    const from = q.length === 1 ? active + 1 : active;
    for (let n = 0; n < choices.length; n++) {
      const i = (from + n) % choices.length;
      if (choices[i]!.label.toLowerCase().startsWith(q)) {
        if (list.hidden) open();
        mark(i);
        return;
      }
    }
  }

  button.addEventListener('click', () => (list.hidden ? open() : close()));
  button.addEventListener('keydown', (e) => {
    const k = e.key;
    const step = Math.max(1, Math.floor(list.clientHeight / (items[0]?.offsetHeight || 30)) - 1);
    if (k === 'ArrowDown' || k === 'ArrowUp') {
      e.preventDefault();
      if (list.hidden) open();
      else mark(Math.min(choices.length - 1, Math.max(0, active + (k === 'ArrowDown' ? 1 : -1))));
    } else if (k === 'PageDown' || k === 'PageUp') {
      if (!list.hidden) {
        e.preventDefault();
        mark(Math.min(choices.length - 1, Math.max(0, active + (k === 'PageDown' ? step : -step))));
      }
    } else if (k === ' ' && typed && performance.now() - typedAt < 700) {
      e.preventDefault();
      seek(' ');
    } else if (k === 'Enter' || k === ' ') {
      if (!list.hidden) {
        e.preventDefault();
        pick(active);
      }
    } else if (k === 'Escape') {
      if (!list.hidden) {
        e.preventDefault();
        e.stopPropagation();
        close();
      }
    } else if (k === 'Tab') close();
    else if (k === 'Home' || k === 'End') {
      if (!list.hidden) {
        e.preventDefault();
        mark(k === 'Home' ? 0 : choices.length - 1);
      }
    } else if (k.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      seek(k);
    }
  });
  button.addEventListener('blur', () => window.setTimeout(() => {
    if (!root.contains(document.activeElement)) close();
  }));

  return { el: root, value: () => current };
}
