// A dropdown drawn by the page itself: the list opens right under its button in every browser and embedded view
// (a native <select> popup is placed by the host and lands in odd spots inside some embedded browsers).
import { h } from './dom';

export interface Choice<T extends string> {
  value: T;
  label: string;
  hint?: string;
}

export function dropdown<T extends string>(
  id: string,
  choices: Choice<T>[],
  value: T,
  onChange: (v: T) => void,
  opts: { up?: boolean; label?: string } = {},
): { el: HTMLElement; value: () => T } {
  let current = value;
  let active = Math.max(0, choices.findIndex((c) => c.value === value));
  const labelOf = (v: T) => choices.find((c) => c.value === v)?.label ?? v;
  const text = h('span', 'dd-value', labelOf(current));
  const button = h(
    'button',
    { type: 'button', id, class: 'input dd-button', 'aria-haspopup': 'listbox', 'aria-expanded': 'false', 'aria-label': opts.label, title: opts.label },
    text,
    h('span', { class: 'dd-chevron', 'aria-hidden': 'true' }),
  );
  const list = h('ul', { class: 'dd-list', role: 'listbox', tabIndex: -1, hidden: true });
  const items = choices.map((c, i) =>
    h(
      'li',
      {
        role: 'option', class: 'dd-item', id: `${id}-o${i}`,
        onmousedown: (e: Event) => e.preventDefault(),
        onclick: () => pick(i),
        onmousemove: () => mark(i),
      },
      h('span', 'dd-label', c.label),
      c.hint ? h('span', 'dd-hint', c.hint) : null,
    ),
  );
  list.append(...items);
  const root = h('div', opts.up ? 'dd dd-up' : 'dd', button, list);

  function mark(i: number): void {
    active = i;
    items.forEach((it, j) => it.classList.toggle('active', j === i));
    list.setAttribute('aria-activedescendant', `${id}-o${i}`);
    items[i]?.scrollIntoView({ block: 'nearest' });
  }
  function open(): void {
    if (!list.hidden) return;
    list.hidden = false;
    button.setAttribute('aria-expanded', 'true');
    items.forEach((it, j) => it.setAttribute('aria-selected', choices[j]!.value === current ? 'true' : 'false'));
    mark(Math.max(0, choices.findIndex((c) => c.value === current)));
    document.addEventListener('pointerdown', outside, true);
  }
  function close(): void {
    if (list.hidden) return;
    list.hidden = true;
    button.setAttribute('aria-expanded', 'false');
    document.removeEventListener('pointerdown', outside, true);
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

  button.addEventListener('click', () => (list.hidden ? open() : close()));
  button.addEventListener('keydown', (e) => {
    const k = e.key;
    if (k === 'ArrowDown' || k === 'ArrowUp') {
      e.preventDefault();
      if (list.hidden) open();
      else mark(Math.min(choices.length - 1, Math.max(0, active + (k === 'ArrowDown' ? 1 : -1))));
    } else if (k === 'Enter' || k === ' ') {
      if (!list.hidden) {
        e.preventDefault();
        pick(active);
      }
    } else if (k === 'Escape' || k === 'Tab') close();
    else if (k === 'Home' || k === 'End') {
      if (!list.hidden) {
        e.preventDefault();
        mark(k === 'Home' ? 0 : choices.length - 1);
      }
    }
  });
  button.addEventListener('blur', () => window.setTimeout(() => {
    if (!root.contains(document.activeElement)) close();
  }));

  return { el: root, value: () => current };
}
