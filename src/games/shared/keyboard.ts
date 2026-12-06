import { palette, roundRectPath } from './canvas';
import type { Btn } from './ui';
import { hit } from './ui';

/**
 * On-screen QWERTY keyboard for the word games. Keys are 'A'–'Z', 'ENTER'
 * and 'BACK'. Physical keyboards send `letter` actions instead (see
 * `input.letters` in the registry).
 */
const ROWS = ['QWERTYUIOP', 'ASDFGHJKL', '+ZXCVBNM-'];

export interface KeyCap extends Btn {
  key: string;
}

/** Lay the keys out in a box starting at (x, y). */
export function layoutKeyboard(x: number, y: number, w: number, keyH: number, gap = 5): KeyCap[] {
  const unit = (w - 9 * gap) / 10;
  const caps: KeyCap[] = [];
  ROWS.forEach((row, r) => {
    const keys = [...row].map((c) => (c === '+' ? 'ENTER' : c === '-' ? 'BACK' : c));
    const widths = keys.map((k) => (k.length > 1 ? unit * 1.5 + gap * 0.5 : unit));
    const total = widths.reduce((a, b) => a + b, 0) + gap * (keys.length - 1);
    let kx = x + (w - total) / 2;
    keys.forEach((k, i) => {
      caps.push({ key: k, x: kx, y: y + r * (keyH + gap), w: widths[i]!, h: keyH });
      kx += widths[i]! + gap;
    });
  });
  return caps;
}

export const keyAt = (caps: KeyCap[], x: number, y: number): string | null => caps.find((c) => hit(c, x, y))?.key ?? null;

export interface KeyStyle {
  fill: string;
  text: string;
  /** A small mark under the letter so state isn't shown by colour alone. */
  mark?: string;
}

export function drawKeyboard(
  g: CanvasRenderingContext2D,
  caps: KeyCap[],
  labels: { enter: string },
  style: (key: string) => KeyStyle | null,
  pressed: string | null,
): void {
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  for (const c of caps) {
    const st = style(c.key);
    g.fillStyle = st?.fill ?? '#2a3d6b';
    roundRectPath(g, c.x, c.y, c.w, c.h, 7);
    g.fill();
    if (pressed === c.key) {
      g.fillStyle = 'rgba(255,255,255,0.25)';
      g.fill();
    }
    g.fillStyle = st?.text ?? palette.text;
    if (c.key === 'ENTER') {
      g.font = '700 12px system-ui, sans-serif';
      g.fillText(labels.enter, c.x + c.w / 2, c.y + c.h / 2 + 1);
    } else if (c.key === 'BACK') {
      g.font = '700 18px system-ui, sans-serif';
      g.fillText('⌫', c.x + c.w / 2, c.y + c.h / 2 + 1);
    } else {
      g.font = '700 17px system-ui, sans-serif';
      g.fillText(c.key, c.x + c.w / 2, c.y + c.h / 2 - (st?.mark ? 3 : 0));
      if (st?.mark) {
        g.font = '700 8px system-ui, sans-serif';
        g.fillText(st.mark, c.x + c.w / 2, c.y + c.h - 8);
      }
    }
  }
  g.textBaseline = 'alphabetic';
}
