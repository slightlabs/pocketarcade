import type { IqSpec, Trial, TrialEnv, Verdict } from '../shared/iq/engine';
import { W, type Ui } from '../shared/iq/ui';
import { pickStrings } from '../shared/i18n';
import { count, frontOf, makePuzzle, matches, sideOf, starsFor, type Heights } from './logic';
import { STRINGS } from './strings';

type P = [number, number];

function make(env: TrialEnv): Trial {
  const S = pickStrings(STRINGS, env.locale);
  const p = makePuzzle(env.rng, env.level);
  const { n } = p;
  const locked = new Set<string>();
  let h: Heights = [];
  let verdict: Verdict | null = null;
  const restart = () => {
    h = p.site.map((row, y) => row.map((_, x) => (locked.has(`${x},${y}`) ? (p.peaks.find((q) => q.x === x && q.y === y)?.h ?? 0) : 0)));
  };
  restart();

  const raise = (x: number, y: number) => {
    if (locked.has(`${x},${y}`)) return;
    h[y]![x] = (h[y]![x]! + 1) % (p.max + 1);
    env.beep(300 + h[y]![x]! * 90, 40);
  };

  const poly = (g: CanvasRenderingContext2D, pts: P[], fill: string, edge = 'rgba(0,0,0,0.35)') => {
    g.beginPath();
    pts.forEach(([x, y]) => g.lineTo(x, y));
    g.closePath();
    g.fillStyle = fill;
    g.fill();
    g.strokeStyle = edge;
    g.lineWidth = 1;
    g.stroke();
  };
  /** The colour of a shadow square: wanted or not, thrown or not. */
  const shade = (want: boolean, got: boolean) => (want ? (got ? '#4c1d95' : '#8b7bb8') : got ? '#f87171' : '#e9e4f5');

  /** The model in its room, with the shadows on the two back walls. */
  const room = (ui: Ui) => {
    const { g } = ui;
    const a = Math.min(40, 148 / n);
    const c = a * 0.78;
    const cx = W / 2;
    const cy = 64 + p.max * c;
    const at = (x: number, y: number, z: number): P => [cx + (x - y) * a, cy + ((x + y) * a) / 2 - z * c];
    const f = frontOf(h);
    const s = sideOf(h);
    for (let i = 0; i < n; i++) {
      for (let z = 0; z < p.max; z++) {
        poly(g, [at(i, 0, z), at(i + 1, 0, z), at(i + 1, 0, z + 1), at(i, 0, z + 1)], shade(z < p.front[i]!, z < f[i]!));
        poly(g, [at(0, i, z), at(0, i + 1, z), at(0, i + 1, z + 1), at(0, i, z + 1)], shade(z < p.side[i]!, z < s[i]!));
      }
    }
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) poly(g, [at(x, y, 0), at(x + 1, y, 0), at(x + 1, y + 1, 0), at(x, y + 1, 0)], p.site[y]![x] ? '#f5f0ff' : '#6b5f86');
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        for (let z = 0; z < h[y]![x]!; z++) {
          const hue = 28 + z * 6;
          poly(g, [at(x, y + 1, z), at(x + 1, y + 1, z), at(x + 1, y + 1, z + 1), at(x, y + 1, z + 1)], `hsl(${hue} 70% ${48 + z * 4}%)`);
          poly(g, [at(x + 1, y, z), at(x + 1, y + 1, z), at(x + 1, y + 1, z + 1), at(x + 1, y, z + 1)], `hsl(${hue} 65% ${36 + z * 4}%)`);
          poly(g, [at(x, y, z + 1), at(x + 1, y, z + 1), at(x + 1, y + 1, z + 1), at(x, y + 1, z + 1)], `hsl(${hue} 80% ${62 + z * 4}%)`);
        }
      }
    }
  };

  /** The plan, with the two shadows folded out flat along its edges. */
  const plan = (ui: Ui) => {
    const { g } = ui;
    const d = 11;
    const u = Math.min(60, Math.floor((252 - p.max * d - 6) / n));
    const x0 = 92;
    const y0 = 326 + p.max * d + 5;
    const f = frontOf(h);
    const s = sideOf(h);
    for (let i = 0; i < n; i++) {
      for (let z = 0; z < p.max; z++) {
        g.strokeStyle = 'rgba(0,0,0,0.35)';
        g.lineWidth = 1;
        g.fillStyle = shade(z < p.front[i]!, z < f[i]!);
        g.fillRect(x0 + i * u, y0 - 5 - (z + 1) * d, u, d);
        g.strokeRect(x0 + i * u, y0 - 5 - (z + 1) * d, u, d);
        g.fillStyle = shade(z < p.side[i]!, z < s[i]!);
        g.fillRect(x0 - 5 - (z + 1) * d, y0 + i * u, d, u);
        g.strokeRect(x0 - 5 - (z + 1) * d, y0 + i * u, d, u);
      }
    }
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        const px = x0 + x * u;
        const py = y0 + y * u;
        const can = p.site[y]![x]!;
        const v = h[y]![x]!;
        ui.box(px + 1, py + 1, u - 2, u - 2, 5, !can ? '#4a3f66' : v ? `hsl(${28 + v * 6} 75% ${50 + v * 4}%)` : '#f5f0ff', p.top && can && !v ? '#8b5cf6' : undefined, 2);
        if (!can) {
          g.strokeStyle = 'rgba(0,0,0,0.5)';
          g.lineWidth = 2;
          g.beginPath();
          for (let k = 1; k < 4; k++) {
            g.moveTo(px + 4, py + (k * u) / 4);
            g.lineTo(px + (k * u) / 4, py + 4);
          }
          g.stroke();
          continue;
        }
        if (v) ui.text(String(v), px + u / 2, py + u / 2 + 1, u * 0.48, '#2e1065', 'center', undefined, 900);
        if (locked.has(`${x},${y}`)) ui.text('🔒', px + u - 8, py + 8, 9);
        ui.hot(px, py, u, u, () => raise(x, y));
      }
    }
    return x0 + n * u;
  };

  return {
    render(ui) {
      const blocks = count(h);
      ui.text(S.blocks(blocks, p.par), 12, 59, 13, '#ddd6fe', 'left');
      room(ui);
      plan(ui);
      const ok = matches(p, h);
      ui.btn(W - 72, 326, 64, 44, S.done, () => (verdict = { stars: starsFor(blocks, p.par), why: S.why(p.par, blocks) }), {
        off: !ok,
        fill: ok ? '#22c55e' : undefined,
        ink: ok ? '#052e16' : '#fff',
      });
      if (ok) ui.text(S.fit, W - 12, 59, 12, '#86efac', 'right');
    },
    restart,
    hint() {
      const q = p.peaks.filter((q) => q.h > 1).find((q) => !locked.has(`${q.x},${q.y}`)) ?? p.peaks.find((q) => !locked.has(`${q.x},${q.y}`));
      if (!q) return false;
      locked.add(`${q.x},${q.y}`);
      h[q.y]![q.x] = q.h;
      return true;
    },
    result: () => verdict,
  };
}

export const spec: IqSpec = {
  id: 'blockwright',
  theme: { bg: '#1e1533', panel: '#3b2a63', accent: '#c4b5fd', ink: '#ede9fe' },
  words: (l) => pickStrings(STRINGS, l),
  make,
};
