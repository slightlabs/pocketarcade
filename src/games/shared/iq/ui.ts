import type { InputAction } from '../contract';
import { roundRectPath } from '../canvas';
import { nextFocus, type Btn } from '../ui';

/**
 * Immediate-mode canvas UI for the IQ games. Each frame a game draws and
 * registers tappable areas with `hot` (or `btn`); taps, arrow-key focus,
 * Space and number keys then work everywhere without per-game code.
 */

export const W = 360;
export const H = 640;

export interface HotOpts {
  off?: boolean;
  /** The number key that presses it. */
  key?: number;
}
export interface BtnOpts extends HotOpts {
  fill?: string;
  ink?: string;
  edge?: string;
  size?: number;
  r?: number;
}
type Hot = Btn & { on: () => void; off: boolean; key?: number };

const FONT = 'system-ui, sans-serif';

export interface Ui {
  g: CanvasRenderingContext2D;
  /** Seconds since the game was opened. */
  time: number;
  /** True while the player is using the keyboard. */
  kb: boolean;
  text(s: string, x: number, y: number, size: number, col?: string, align?: CanvasTextAlign, max?: number, weight?: number): void;
  /** Wrapped text; returns the y below the last line. */
  para(s: string, x: number, y: number, maxW: number, size: number, col?: string, align?: CanvasTextAlign): number;
  box(x: number, y: number, w: number, h: number, r: number, fill?: string, edge?: string, lw?: number): void;
  btn(x: number, y: number, w: number, h: number, label: string, on: () => void, o?: BtnOpts): void;
  hot(x: number, y: number, w: number, h: number, on: () => void, o?: HotOpts): void;
}

export interface UiHost extends Ui {
  begin(g: CanvasRenderingContext2D, time: number): void;
  /** Forget this frame's areas, e.g. when a card covers them. */
  cover(): void;
  /** Call after drawing: shows the focus ring. */
  end(): void;
  input(a: InputAction): boolean;
  focusAt(x: number, y: number): void;
}

export function createUi(): UiHost {
  let hots: Hot[] = [];
  let fx = W / 2;
  let fy = H / 2;
  /** The focused area: whichever is nearest the focus point, so it survives redraws. */
  const focused = () => {
    let best = -1;
    let bd = Infinity;
    hots.forEach((h, i) => {
      const d = Math.hypot(h.x + h.w / 2 - fx, h.y + h.h / 2 - fy);
      if (!h.off && d < bd) {
        bd = d;
        best = i;
      }
    });
    return best;
  };
  const ui: UiHost = {
    g: null as unknown as CanvasRenderingContext2D,
    time: 0,
    kb: false,
    text(s, x, y, size, col = '#e6edf7', align = 'center', max, weight = 700) {
      const { g } = ui;
      g.font = `${weight} ${size}px ${FONT}`;
      g.fillStyle = col;
      g.textAlign = align;
      g.textBaseline = 'middle';
      g.fillText(s, x, y, max);
    },
    para(s, x, y, maxW, size, col, align = 'center') {
      const { g } = ui;
      g.font = `600 ${size}px ${FONT}`;
      let line = '';
      for (const w of s.split(' ')) {
        const test = line ? `${line} ${w}` : w;
        if (line && g.measureText(test).width > maxW) {
          ui.text(line, x, y, size, col, align, undefined, 600);
          y += size * 1.35;
          line = w;
        } else line = test;
      }
      ui.text(line, x, y, size, col, align, undefined, 600);
      return y + size * 1.35;
    },
    box(x, y, w, h, r, fill, edge, lw = 1.5) {
      const { g } = ui;
      roundRectPath(g, x, y, w, h, r);
      if (fill) {
        g.fillStyle = fill;
        g.fill();
      }
      if (edge) {
        g.strokeStyle = edge;
        g.lineWidth = lw;
        g.stroke();
      }
    },
    btn(x, y, w, h, label, on, o = {}) {
      const { g } = ui;
      g.globalAlpha = o.off ? 0.35 : 1;
      ui.box(x, y, w, h, o.r ?? 10, o.fill ?? 'rgba(255,255,255,0.12)', o.edge);
      ui.text(label, x + w / 2, y + h / 2 + 1, o.size ?? 14, o.ink ?? '#fff', 'center', w - 8, 800);
      g.globalAlpha = 1;
      ui.hot(x, y, w, h, on, o);
    },
    hot(x, y, w, h, on, o = {}) {
      hots.push({ x, y, w, h, on, off: !!o.off, key: o.key });
    },
    begin(g, time) {
      ui.g = g;
      ui.time = time;
      hots = [];
    },
    cover() {
      hots = [];
    },
    end() {
      const h = ui.kb ? hots[focused()] : undefined;
      if (h) ui.box(h.x - 3, h.y - 3, h.w + 6, h.h + 6, 10, undefined, '#fbbf24', 3);
    },
    focusAt(x, y) {
      fx = x;
      fy = y;
    },
    input(a) {
      if (a.type === 'pointer') {
        ui.kb = false;
        if (a.phase !== 'down') return false;
        for (let i = hots.length - 1; i >= 0; i--) {
          const h = hots[i]!;
          if (a.x >= h.x && a.x <= h.x + h.w && a.y >= h.y && a.y <= h.y + h.h) {
            if (!h.off) {
              ui.focusAt(h.x + h.w / 2, h.y + h.h / 2);
              h.on();
            }
            return true;
          }
        }
        return false;
      }
      if (a.type === 'direction') {
        if (!a.pressed) return false;
        ui.kb = true;
        const i = nextFocus(hots.map((h) => (h.off ? null : h)), focused(), a.dir);
        const h = hots[i];
        if (h) ui.focusAt(h.x + h.w / 2, h.y + h.h / 2);
        return true;
      }
      if (a.type === 'primary') {
        ui.kb = true;
        const h = hots[focused()];
        if (h) h.on();
        return true;
      }
      if (a.type === 'digit') {
        const h = hots.find((q) => q.key === a.value && !q.off);
        if (h) {
          ui.kb = true;
          h.on();
        }
        return !!h;
      }
      return false;
    },
  };
  return ui;
}
