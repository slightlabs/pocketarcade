import type { InputAction } from '../shared/contract';
import type { IqSpec, Trial, TrialEnv, Verdict } from '../shared/iq/engine';
import { W } from '../shared/iq/ui';
import { pickStrings } from '../shared/i18n';
import { EXIT_ROW, N, parse, range, solve, solved, starsFor, type Car } from './logic';
import { STRINGS } from './strings';
import { yardFor } from './yards';

const X0 = 18;
const Y0 = 96;
const U = 54;
const PAINT = ['#ef4444', '#3b82f6', '#22c55e', '#eab308', '#a855f7', '#14b8a6', '#f97316', '#ec4899', '#64748b', '#84cc16', '#06b6d4', '#d6d3d1', '#8b5cf6', '#b45309'];

/** A vehicle seen from above, nose to the right or the bottom. */
function drawCar(g: CanvasRenderingContext2D, c: Car, i: number, at: number, picked: boolean): void {
  const L = c.len * U - 8;
  const w = U - 12;
  g.save();
  if (c.across) g.translate(X0 + at * U + 4, Y0 + c.lane * U + 6);
  else {
    g.translate(X0 + c.lane * U + U - 6, Y0 + at * U + 4);
    g.rotate(Math.PI / 2);
  }
  const rr = (x: number, y: number, ww: number, h: number, r: number, col: string) => {
    g.fillStyle = col;
    g.beginPath();
    if (g.roundRect) g.roundRect(x, y, ww, h, r);
    else g.rect(x, y, ww, h);
    g.fill();
  };
  rr(2, 3, L, w, 10, 'rgba(0,0,0,0.35)');
  for (const x of [L * 0.16, L * 0.72]) {
    rr(x, -2, 14, 5, 2, '#111');
    rr(x, w - 3, 14, 5, 2, '#111');
  }
  const col = PAINT[i % PAINT.length]!;
  if (c.len === 3) {
    rr(0, 0, L * 0.7, w, 5, '#e7e5e4');
    rr(4, 4, L * 0.7 - 8, w - 8, 3, col);
    rr(L * 0.72, 2, L * 0.28, w - 4, 8, col);
    rr(L * 0.86, 7, 9, w - 14, 3, '#1e293b');
  } else {
    rr(0, 0, L, w, 11, col);
    rr(L * 0.22, 5, L * 0.5, w - 10, 6, 'rgba(255,255,255,0.28)');
    rr(L * 0.66, 6, 11, w - 12, 4, '#1e293b');
    rr(L * 0.14, 7, 8, w - 14, 4, '#1e293b');
  }
  rr(L - 5, 4, 4, 7, 2, '#fef9c3');
  rr(L - 5, w - 11, 4, 7, 2, '#fef9c3');
  if (i === 0) {
    g.fillStyle = '#fff';
    g.font = '900 18px system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('★', L * 0.46, w / 2 + 1);
  }
  if (picked) {
    g.strokeStyle = '#fff';
    g.lineWidth = 3;
    g.strokeRect(-1, -1, L + 2, w + 2);
  }
  g.restore();
}

function make(env: TrialEnv): Trial {
  const S = pickStrings(STRINGS, env.locale);
  const { yard, par } = yardFor(env.level, env.rng);
  const { cars, pos: start } = parse(yard);
  let pos = [...start];
  let past: { pos: number[]; last: number; moves: number }[] = [];
  let moves = 0;
  let last = -1;
  let drag: { i: number; grab: number; at: number; lo: number; hi: number } | null = null;
  let picked = -1;
  let out = 0;
  let verdict: Verdict | null = null;

  const move = (i: number, to: number) => {
    if (to === pos[i] || out) return;
    past.push({ pos: [...pos], last, moves });
    pos[i] = to;
    if (last !== i) moves++;
    last = i;
    env.beep(i === 0 ? 420 : 300, 50);
    if (solved({ cars }, pos)) out = 0.01;
  };
  const carAt = (x: number, y: number) =>
    cars.findIndex((c, i) => {
      const a = pos[i]!;
      const cx = X0 + (c.across ? a : c.lane) * U;
      const cy = Y0 + (c.across ? c.lane : a) * U;
      return x >= cx && y >= cy && x <= cx + (c.across ? c.len : 1) * U && y <= cy + (c.across ? 1 : c.len) * U;
    });

  return {
    update(dt) {
      if (!out || verdict) return;
      out += dt * (env.reducedMotion ? 9 : 1.4);
      if (out >= 1) verdict = { stars: starsFor(moves, par), why: S.why(moves, par) };
    },
    input(a: InputAction) {
      if (out) return true;
      if (a.type === 'pointer') {
        const along = (c: Car) => (c.across ? (a.x - X0) / U : (a.y - Y0) / U);
        if (a.phase === 'down') {
          picked = -1;
          const i = carAt(a.x, a.y);
          if (i < 0) return false;
          const [lo, hi] = range(cars, pos, i);
          drag = { i, grab: along(cars[i]!) - pos[i]!, at: pos[i]!, lo, hi };
          return true;
        }
        if (!drag) return false;
        if (a.phase === 'move') drag.at = Math.max(drag.lo, Math.min(drag.hi, along(cars[drag.i]!) - drag.grab));
        else {
          const d = drag;
          drag = null;
          move(d.i, Math.round(d.at));
        }
        return true;
      }
      if (picked >= 0 && a.type === 'direction' && a.pressed) {
        const c = cars[picked]!;
        const step = a.dir === 'left' || a.dir === 'up' ? -1 : 1;
        if (c.across === (a.dir === 'left' || a.dir === 'right')) {
          const [lo, hi] = range(cars, pos, picked);
          const to = pos[picked]! + step;
          if (to >= lo && to <= hi) move(picked, to);
        }
        return true;
      }
      if (picked >= 0 && a.type === 'primary') {
        picked = -1;
        return true;
      }
      return false;
    },
    render(ui) {
      const { g } = ui;
      ui.text(S.moves(moves, par), W / 2, 68, 14, '#fef08a');
      ui.box(X0 - 10, Y0 - 10, N * U + 20, N * U + 20, 12, '#1f2937', '#9ca3af', 4);
      for (let i = 0; i < N * N; i++) {
        g.strokeStyle = 'rgba(255,255,255,0.1)';
        g.lineWidth = 1;
        g.strokeRect(X0 + (i % N) * U + 0.5, Y0 + Math.floor(i / N) * U + 0.5, U - 1, U - 1);
      }
      // The gate.
      g.fillStyle = '#1f2937';
      g.fillRect(X0 + N * U + 4, Y0 + EXIT_ROW * U, 20, U);
      ui.text('➜', X0 + N * U + 8, Y0 + EXIT_ROW * U + U / 2, 18, '#4ade80');
      cars.forEach((c, i) => {
        const at = drag?.i === i ? drag.at : pos[i]! + (i === 0 && out ? out * 3 : 0);
        drawCar(g, c, i, at, picked === i);
        const p = pos[i]!;
        ui.hot(X0 + (c.across ? p : c.lane) * U, Y0 + (c.across ? c.lane : p) * U, (c.across ? c.len : 1) * U, (c.across ? 1 : c.len) * U, () => (picked = i));
      });
      ui.btn(10, 450, W - 20, 44, S.undo, () => {
        const b = past.pop();
        if (b) ({ pos, last, moves } = b);
      }, { off: !past.length || !!out });
    },
    restart() {
      if (out) return;
      pos = [...start];
      past = [];
      moves = 0;
      last = -1;
      picked = -1;
    },
    hint() {
      const s = out ? null : solve(cars, pos)?.[0];
      if (!s) return false;
      move(s[0], s[1]);
      return true;
    },
    result: () => verdict,
  };
}

export const spec: IqSpec = {
  id: 'gridlock',
  theme: { bg: '#374151', panel: '#1f2937', accent: '#facc15', ink: '#f3f4f6' },
  words: (l) => pickStrings(STRINGS, l),
  make,
  backdrop(g) {
    // Painted stripes round the yard.
    g.fillStyle = 'rgba(250,204,21,0.07)';
    for (let i = -10; i < 22; i += 2) {
      g.beginPath();
      g.moveTo(i * 30, 640);
      g.lineTo(i * 30 + 30, 640);
      g.lineTo(i * 30 + 350, 0);
      g.lineTo(i * 30 + 320, 0);
      g.fill();
    }
  },
};
