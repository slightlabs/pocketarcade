import type { IqSpec, TrialEnv } from '../shared/iq/engine';
import { tasks, type Mark, type Task } from '../shared/iq/kids';
import { W, type Ui } from '../shared/iq/ui';
import { pickStrings } from '../shared/i18n';
import { bestCut, CUTS, fits, makeOrder, right, slices, type Frac } from './logic';
import { STRINGS } from './strings';

const TOPS = ['🍄', '🫒', '🍅', '🌶️', '🍍'];
const CX = W / 2;
const CY = 292;
const R = 128;

function pizza(env: TrialEnv, i: number, mark: Mark): Task {
  const S = pickStrings(STRINGS, env.locale);
  const o = makeOrder(env.rng, env.level, i);
  let tops: number[] = Array.from({ length: o.cut }, () => -1);
  let hand = 0;
  const n = () => tops.length;

  const serve = () => {
    if (right(o, tops)) return mark(true);
    if (!fits(o, n())) return mark(false, S.cannot(n()));
    const w = o.wishes.find((q) => tops.filter((t) => t === q.top).length !== slices(q, n()))!;
    mark(false, `${TOPS[w.top]} ${S.got(tops.filter((t) => t === w.top).length, n())}`);
  };
  const frac = (ui: Ui, f: Frac, x: number) => {
    ui.text(String(f.n), x, 88, 24, '#7c2d12', 'center', undefined, 900);
    ui.g.fillStyle = '#7c2d12';
    ui.g.fillRect(x - 15, 102, 30, 3);
    ui.text(String(f.d), x, 119, 24, '#7c2d12', 'center', undefined, 900);
  };

  return {
    render(ui) {
      const { g } = ui;
      // The order.
      ui.box(14, 72, W - 28, 64, 12, '#fffbeb', '#f59e0b', 2);
      const room = (W - 28) / o.wishes.length;
      o.wishes.forEach((w, k) => {
        let x = 14 + room * (k + 0.5) - (w.parts.length * 25 + (w.less ? 55 : 0));
        if (w.less) {
          ui.text(S.eaten, x + 24, 104, 14, '#7c2d12', 'center', 120, 800);
          x += 108;
        }
        w.parts.forEach((f, j) => {
          if (j) {
            ui.text('+', x + 2, 104, 24, '#7c2d12');
            x += 36;
          }
          frac(ui, f, x);
          x += 34;
        });
        ui.text(TOPS[w.top]!, x + 10, 104, 30);
      });
      // The pizza.
      g.fillStyle = '#b45309';
      g.beginPath();
      g.arc(CX, CY, R + 10, 0, Math.PI * 2);
      g.fill();
      const wedge = (Math.PI * 2) / Math.max(1, n());
      const off = -Math.PI / 2;
      for (let k = 0; k < Math.max(1, n()); k++) {
        g.beginPath();
        g.moveTo(CX, CY);
        g.arc(CX, CY, R, off + k * wedge, off + (k + 1) * wedge);
        g.closePath();
        g.fillStyle = tops[k] !== undefined && tops[k]! >= 0 ? '#fb923c' : '#fde68a';
        g.fill();
        if (!n()) continue;
        g.strokeStyle = '#b45309';
        g.lineWidth = 4;
        g.stroke();
        const mid = off + (k + 0.5) * wedge;
        const x = CX + Math.cos(mid) * R * 0.64;
        const y = CY + Math.sin(mid) * R * 0.64;
        const size = n() > 8 ? 22 : 30;
        if (tops[k]! >= 0) {
          ui.text(TOPS[tops[k]!]!, x, y, size);
          if (n() < 7) {
            ui.text(TOPS[tops[k]!]!, x + Math.cos(mid) * 32, y + Math.sin(mid) * 32, 20);
            ui.text(TOPS[tops[k]!]!, x - Math.cos(mid) * 34, y - Math.sin(mid) * 34, 18);
          }
        }
        const s = n() > 10 ? 36 : n() > 6 ? 46 : 64;
        ui.hot(x - s / 2, y - s / 2, s, s, () => {
          const t = o.wishes[hand]!.top;
          tops[k] = tops[k] === t ? -1 : t;
          env.beep(480, 40);
        });
      }
      if (!o.cut) {
        ui.text(S.cut, 14, 150, 13, '#fed7aa', 'left');
        CUTS.forEach((c, k) =>
          ui.btn(12 + (k % 8) * 42.5, 440, 39, 44, String(c), () => {
            tops = Array.from({ length: c }, () => -1);
            env.beep(320, 50);
          }, { fill: n() === c ? '#f59e0b' : undefined, size: 17 }),
        );
      }
      if (o.wishes.length > 1) o.wishes.forEach((w, k) => ui.btn(12 + k * 64, 490, 58, 52, TOPS[w.top]!, () => (hand = k), { fill: hand === k ? '#f59e0b' : undefined, size: 26 }));
      const x = o.wishes.length > 1 ? 146 : 80;
      ui.btn(x, 490, W - x - (o.wishes.length > 1 ? 12 : 80), 52, S.serve, serve, { fill: '#16a34a', size: 20, off: !n() });
    },
    hint() {
      const cut = fits(o, n()) && n() ? n() : bestCut(o);
      if (cut !== n()) {
        tops = Array.from({ length: cut }, () => -1);
        return true;
      }
      // Take one wrong slice back, or cover one more.
      for (const w of o.wishes) {
        const have = tops.filter((t) => t === w.top).length;
        const need = slices(w, cut);
        if (have < need) {
          const spare = o.wishes.find((q) => tops.filter((t) => t === q.top).length > slices(q, cut));
          const k = tops.indexOf(-1) >= 0 ? tops.indexOf(-1) : tops.indexOf(spare?.top ?? -2);
          if (k < 0) return false;
          tops[k] = w.top;
          return true;
        }
        if (have > need) {
          tops[tops.lastIndexOf(w.top)] = -1;
          return true;
        }
      }
      return false;
    },
  };
}

export const spec: IqSpec = {
  id: 'pizza-parts',
  theme: { bg: '#9a3412', panel: '#7c2d12', accent: '#fde047', ink: '#fff7ed' },
  words: (l) => pickStrings(STRINGS, l),
  kids: true,
  make: (env) => tasks(env, 4, (i, mark) => pizza(env, i, mark)),
  backdrop(g) {
    // A checked tablecloth.
    g.fillStyle = 'rgba(255,255,255,0.05)';
    for (let y = 0; y < 16; y++) for (let x = 0; x < 9; x++) if ((x + y) % 2) g.fillRect(x * 40, y * 40, 40, 40);
  },
};
