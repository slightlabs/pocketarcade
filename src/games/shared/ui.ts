import type { Direction, InputAction } from './contract';
import { palette, roundRectPath } from './canvas';

/**
 * Small canvas UI kit for tap-driven games (the Brain & maths games):
 * buttons, tap detection and arrow-key focus, so every button can be
 * reached with touch, mouse or keyboard alone.
 */

export interface Btn {
  x: number;
  y: number;
  w: number;
  h: number;
}

export const hit = (b: Btn, x: number, y: number) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;

export type BtnState = 'normal' | 'selected' | 'disabled' | 'good' | 'bad';

export interface ButtonStyle {
  state?: BtnState;
  /** Draw the keyboard focus ring. */
  focus?: boolean;
  font?: string;
  radius?: number;
  /** Small label in the corner, e.g. the key that presses it. */
  key?: string;
}

const FILLS: Record<BtnState, { fill: string; edge: string; text: string }> = {
  normal: { fill: palette.panel, edge: 'rgba(138,155,189,0.35)', text: palette.text },
  selected: { fill: '#134e4a', edge: palette.cyan, text: palette.text },
  disabled: { fill: '#101c3a', edge: 'rgba(138,155,189,0.12)', text: '#4b5b7c' },
  good: { fill: '#14532d', edge: '#4ade80', text: palette.text },
  bad: { fill: '#4c1d1d', edge: palette.red, text: palette.text },
};

export function drawButton(g: CanvasRenderingContext2D, b: Btn, label: string, style: ButtonStyle = {}): void {
  const st = FILLS[style.state ?? 'normal'];
  const r = style.radius ?? 12;
  g.fillStyle = st.fill;
  roundRectPath(g, b.x, b.y, b.w, b.h, r);
  g.fill();
  g.strokeStyle = st.edge;
  g.lineWidth = style.state === 'selected' || style.state === 'good' || style.state === 'bad' ? 2.5 : 1.5;
  g.stroke();
  if (style.focus) {
    g.strokeStyle = palette.amber;
    g.lineWidth = 3;
    roundRectPath(g, b.x - 4, b.y - 4, b.w + 8, b.h + 8, r + 3);
    g.stroke();
  }
  if (label) {
    g.fillStyle = st.text;
    g.font = style.font ?? '700 18px system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(label, b.x + b.w / 2, b.y + b.h / 2 + 1);
  }
  if (style.key) {
    g.fillStyle = palette.muted;
    g.font = '600 11px ui-monospace, Menlo, Consolas, monospace';
    g.textAlign = 'left';
    g.textBaseline = 'top';
    g.fillText(style.key, b.x + 6, b.y + 5);
  }
}

/**
 * Index of the button nearest `from` in direction `dir` (or `from` itself if
 * none lies that way). Buttons further off-axis count as further away.
 */
export function nextFocus(btns: (Btn | null)[], from: number, dir: Direction): number {
  const cur = btns[from];
  if (!cur) return btns.findIndex(Boolean);
  const cx = cur.x + cur.w / 2;
  const cy = cur.y + cur.h / 2;
  let best = from;
  let bestScore = Infinity;
  btns.forEach((b, i) => {
    if (!b || i === from) return;
    const dx = b.x + b.w / 2 - cx;
    const dy = b.y + b.h / 2 - cy;
    const along = dir === 'left' ? -dx : dir === 'right' ? dx : dir === 'up' ? -dy : dy;
    const across = dir === 'left' || dir === 'right' ? Math.abs(dy) : Math.abs(dx);
    if (along <= 1) return;
    const score = along + across * 2.5;
    if (score < bestScore) {
      bestScore = score;
      best = i;
    }
  });
  return best;
}

/** Turns pointer actions into taps: a press and release that barely moved. */
export function createTapper(slop = 14) {
  let down: { x: number; y: number } | null = null;
  return {
    /** Returns the tap position on release, else null. */
    handle(a: InputAction): { x: number; y: number; down: { x: number; y: number } } | null {
      if (a.type !== 'pointer') return null;
      if (a.phase === 'down') down = { x: a.x, y: a.y };
      else if (a.phase === 'up' && down) {
        const d = down;
        down = null;
        if (Math.hypot(a.x - d.x, a.y - d.y) <= slop) return { x: a.x, y: a.y, down: d };
      }
      return null;
    },
    cancel() {
      down = null;
    },
  };
}

/** Draw text wrapped to `maxW`; returns the y below the last line. */
export function wrapText(g: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, lineH: number): number {
  const words = text.split(' ');
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (g.measureText(test).width > maxW && line) {
      g.fillText(line, x, y);
      y += lineH;
      line = w;
    } else line = test;
  }
  if (line) {
    g.fillText(line, x, y);
    y += lineH;
  }
  return y;
}

/** Text helper with sensible defaults. */
export function text(
  g: CanvasRenderingContext2D,
  s: string,
  x: number,
  y: number,
  font: string,
  color: string = palette.text,
  align: CanvasTextAlign = 'center',
): void {
  g.font = font;
  g.fillStyle = color;
  g.textAlign = align;
  g.textBaseline = 'middle';
  g.fillText(s, x, y);
}
