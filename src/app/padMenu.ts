import { nextFocus } from '../games/shared/ui';
import type { Direction } from '../games/shared/contract';
import { href } from './router';

/** Moving around the app's own pages and menus with a controller: focus, click and back. */

const FOCUSABLE = 'a[href], button:not(:disabled), select, textarea, input:not([type=hidden], :disabled), summary';

const visible = (el: HTMLElement) => {
  const r = el.getBoundingClientRect();
  // Checkboxes and radio buttons can be visually hidden inside a label that is on show.
  const box = r.width > 2 && r.height > 2 ? r : el.closest('label')?.getBoundingClientRect();
  return box && box.width > 2 && box.height > 2 && getComputedStyle(el).visibility !== 'hidden' ? box : null;
};

export function moveFocus(dir: Direction): void {
  const els: HTMLElement[] = [];
  const boxes: { x: number; y: number; w: number; h: number }[] = [];
  for (const el of document.querySelectorAll<HTMLElement>(FOCUSABLE)) {
    const r = !el.classList.contains('skip-link') && visible(el);
    if (!r) continue;
    els.push(el);
    boxes.push({ x: r.left, y: r.top, w: r.width, h: r.height });
  }
  const at = els.indexOf(document.activeElement as HTMLElement);
  const to = at < 0 ? els.findIndex((e) => e.closest('.overlay, main')) : nextFocus(boxes, at, dir);
  const el = els[Math.max(0, to)];
  el?.focus();
  el?.scrollIntoView({ block: 'nearest' });
}

/** Click what has focus. A drop-down list can't be opened from a script, so it steps to its next option. */
export function press(): void {
  const el = document.activeElement;
  if (el instanceof HTMLSelectElement) {
    el.selectedIndex = (el.selectedIndex + 1) % el.options.length;
    el.dispatchEvent(new Event('change', { bubbles: true }));
  } else if (el instanceof HTMLElement && el.matches(FOCUSABLE)) el.click();
}

export function goHome(): void {
  if (location.hash.replace(/^#\/?/, '')) location.hash = href.home();
}
