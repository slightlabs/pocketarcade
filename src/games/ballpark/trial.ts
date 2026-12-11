import type { IqSpec, Trial, TrialEnv, Verdict } from '../shared/iq/engine';
import { W, type Ui } from '../shared/iq/ui';
import { createRng } from '../shared/math';
import { pickStrings } from '../shared/i18n';
import { makeQuestions, points, ROUNDS, starsFor, type Question } from './logic';
import { STRINGS } from './strings';

const X0 = 34;
const X1 = W - 34;
const SY = 428;
const BOX = { x: 20, y: 110, w: W - 40, h: 250 };

/** Everything to be judged, laid out the same way each time it is drawn. */
function layout(q: Question) {
  const rng = createRng(q.seed);
  if (q.kind === 'dots') {
    const dots: [number, number][] = [];
    let gap = 15;
    while (dots.length < q.truth) {
      const x = 16 + rng() * (BOX.w - 32);
      const y = 16 + rng() * (BOX.h - 32);
      if (dots.every((d) => Math.hypot(d[0] - x, d[1] - y) > gap)) dots.push([x, y]);
      else gap *= 0.999;
    }
    return { dots, cells: [], turn: 0 };
  }
  if (q.kind === 'part') {
    // A hundred squares, coloured in growing blots.
    const cells: boolean[] = Array.from({ length: 100 }, () => false);
    let n = 0;
    while (n < q.truth) {
      const open = cells.map((on, i) => ({ on, i })).filter(({ on, i }) => !on && ((i % 10 && cells[i - 1]) || cells[i - 10] || cells[i + 10] || (i % 10 < 9 && cells[i + 1])));
      const i = n < 2 || !open.length || rng() < 0.12 ? Math.floor(rng() * 100) : open[Math.floor(rng() * open.length)]!.i;
      if (cells[i]) continue;
      cells[i] = true;
      n++;
    }
    return { dots: [], cells, turn: 0 };
  }
  return { dots: [], cells: [], turn: rng() * Math.PI * 2 };
}

function make(env: TrialEnv): Trial {
  const S = pickStrings(STRINGS, env.locale);
  const qs = makeQuestions(env.rng, env.level);
  let at = 0;
  let what = layout(qs[0]!);
  let phase: 'ready' | 'show' | 'set' | 'told' = 'ready';
  let t = 0;
  let lo = 0.3;
  let hi = 0.7;
  let grip: 'lo' | 'hi' | null = null;
  let half: [number, number] | null = null;
  let total = 0;
  let got = 0;
  let verdict: Verdict | null = null;

  const q = () => qs[at]!;
  const value = (k: number) => Math.round(k * q().max);
  const step = () => Math.max(1, Math.round(q().max / 100)) / q().max;
  const begin = () => {
    what = layout(q());
    phase = q().time ? 'ready' : 'set';
    t = 0;
    lo = 0.3;
    hi = 0.7;
    half = null;
  };
  begin();
  const nudge = (end: 'lo' | 'hi', by: number) => {
    if (end === 'lo') lo = Math.max(0, Math.min(hi, lo + by * step()));
    else hi = Math.min(1, Math.max(lo, hi + by * step()));
  };
  const lock = () => {
    got = points(q(), value(lo), value(hi));
    total += got;
    phase = 'told';
    env.beep(got ? 500 + got * 4 : 180, 140);
  };
  const next = () => {
    if (verdict) return;
    if (at + 1 < ROUNDS) {
      at++;
      begin();
    } else {
      const mean = Math.round(total / ROUNDS);
      verdict = { stars: starsFor(mean), why: S.why(mean) };
    }
  };

  const picture = (ui: Ui) => {
    const { g } = ui;
    const k = q();
    if (k.kind === 'dots') {
      g.fillStyle = '#fdba74';
      for (const [x, y] of what.dots) {
        g.beginPath();
        g.arc(BOX.x + x, BOX.y + y, 4.5, 0, Math.PI * 2);
        g.fill();
      }
    } else if (k.kind === 'part') {
      const c = 23;
      what.cells.forEach((on, i) => {
        g.fillStyle = on ? '#fb923c' : 'rgba(255,255,255,0.14)';
        g.fillRect(W / 2 - 5 * c + (i % 10) * c, BOX.y + 10 + Math.floor(i / 10) * c, c + 0.5, c + 0.5);
      });
    } else if (k.kind === 'length') {
      const px = 2.9;
      ui.box(BOX.x + 12, BOX.y + 70, k.parts[0]! * px, 26, 4, '#7dd3fc');
      ui.text(String(k.parts[0]), BOX.x + 18 + k.parts[0]! * px, BOX.y + 84, 18, '#7dd3fc', 'left', undefined, 800);
      ui.box(BOX.x + 12, BOX.y + 150, k.truth * px, 26, 4, '#fb923c');
      ui.text('?', BOX.x + 18 + k.truth * px, BOX.y + 164, 18, '#fb923c', 'left', undefined, 800);
    } else if (k.kind === 'angle') {
      const cx = W / 2;
      const cy = BOX.y + BOX.h / 2;
      const a = (k.truth * Math.PI) / 180;
      g.fillStyle = 'rgba(251,146,60,0.45)';
      g.beginPath();
      g.moveTo(cx, cy);
      g.arc(cx, cy, 46, what.turn, what.turn + a);
      g.fill();
      g.strokeStyle = '#fff7ed';
      g.lineWidth = 5;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(cx + Math.cos(what.turn) * 110, cy + Math.sin(what.turn) * 110);
      g.lineTo(cx, cy);
      g.lineTo(cx + Math.cos(what.turn + a) * 110, cy + Math.sin(what.turn + a) * 110);
      g.stroke();
    } else if (k.kind === 'sum') k.parts.forEach((n, i) => ui.text(String(n), W / 2 + (i % 2 ? 60 : -60), BOX.y + 40 + Math.floor(i / 2) * 56, 34, '#ffedd5', 'center', undefined, 800));
    else ui.text(`${k.parts[0]} × ${k.parts[1]}`, W / 2, BOX.y + BOX.h / 2, 50, '#ffedd5', 'center', undefined, 800);
  };

  return {
    input(a) {
      if (a.type !== 'pointer' || phase !== 'set') return false;
      const k = Math.max(0, Math.min(1, (a.x - X0) / (X1 - X0)));
      if (a.phase === 'down' && Math.abs(a.y - SY) < 30) grip = k < lo ? 'lo' : k > hi ? 'hi' : Math.abs(k - lo) < Math.abs(k - hi) ? 'lo' : 'hi';
      else if (a.phase === 'up') {
        const was = grip;
        grip = null;
        return was !== null;
      } else if (a.phase !== 'move') return false;
      if (!grip) return false;
      if (grip === 'lo') lo = Math.min(k, hi);
      else hi = Math.max(k, lo);
      return true;
    },
    update(dt) {
      t += dt;
      if (phase === 'show' && t > q().time) {
        phase = 'set';
        t = 0;
      }
    },
    render(ui) {
      const { g } = ui;
      const k = q();
      ui.text(S.round(at + 1, ROUNDS), 12, 62, 13, '#fed7aa', 'left');
      ui.text(S.score(total), W - 12, 62, 13, '#fde047', 'right', undefined, 800);
      ui.text(S.ask[k.kind], W / 2, 92, 18, '#fff', 'center', W - 24, 800);
      ui.box(BOX.x, BOX.y, BOX.w, BOX.h, 14, 'rgba(0,0,0,0.3)');
      if (phase === 'ready')
        ui.btn(W / 2 - 80, BOX.y + 95, 160, 60, S.show, () => {
          phase = 'show';
          t = 0;
        }, { fill: '#fb923c', ink: '#431407', size: 18 });
      else if (phase === 'show' || phase === 'told' || !k.time) picture(ui);
      else ui.text('?', W / 2, BOX.y + BOX.h / 2, 80, 'rgba(255,255,255,0.2)', 'center', undefined, 900);
      if (phase === 'show') {
        g.fillStyle = '#fde047';
        g.fillRect(BOX.x + 10, BOX.y + BOX.h + 6, (BOX.w - 20) * (1 - t / k.time), 5);
      }
      const dim = phase === 'ready' || phase === 'show';
      g.globalAlpha = dim ? 0.35 : 1;
      const px = (v: number) => X0 + v * (X1 - X0);
      ui.box(X0 - 4, SY - 5, X1 - X0 + 8, 10, 5, 'rgba(255,255,255,0.22)');
      if (half) ui.box(px(half[0]), SY - 10, px(half[1]) - px(half[0]), 20, 5, 'rgba(167,139,250,0.5)');
      ui.box(px(lo), SY - 7, px(hi) - px(lo), 14, 5, '#fde047');
      ui.text('0', X0, SY + 26, 11, '#fed7aa');
      ui.text(String(k.max), X1, SY + 26, 11, '#fed7aa');
      for (const [e, v] of [['lo', lo], ['hi', hi]] as const) {
        g.fillStyle = grip === e ? '#fde047' : '#fff';
        g.beginPath();
        g.arc(px(v), SY, 14, 0, Math.PI * 2);
        g.fill();
      }
      ui.text(`${value(lo)} – ${value(hi)}`, W / 2, SY - 38, 24, '#fff', 'center', undefined, 900);
      g.globalAlpha = 1;
      if (phase === 'told') {
        const tx = px(Math.min(1, k.truth / k.max));
        g.fillStyle = got ? '#4ade80' : '#f87171';
        g.fillRect(tx - 2.5, SY - 22, 5, 44);
        ui.text(`${S.was(k.truth)} · ${S.points(got)}`, W / 2, 492, 17, got ? '#86efac' : '#fca5a5', 'center', W - 24, 800);
        ui.btn(80, 520, W - 160, 54, S.next, next, { fill: '#fb923c', ink: '#431407', size: 18 });
        return;
      }
      const off = phase !== 'set';
      ui.btn(12, 468, 46, 44, '◀', () => nudge('lo', -1), { off });
      ui.btn(62, 468, 46, 44, '▶', () => nudge('lo', 1), { off });
      ui.btn(W - 108, 468, 46, 44, '◀', () => nudge('hi', -1), { off });
      ui.btn(W - 58, 468, 46, 44, '▶', () => nudge('hi', 1), { off });
      ui.btn(80, 522, W - 160, 54, S.lock, lock, { off, fill: '#fde047', ink: '#431407', size: 18 });
    },
    hint() {
      if (phase !== 'set' || half) return false;
      // A quarter of the slider that holds the answer.
      const k = q().truth / q().max;
      const from = Math.max(0, Math.min(0.75, k - 0.25 * env.rng()));
      half = [from, from + 0.25];
      return true;
    },
    result: () => verdict,
  };
}

export const spec: IqSpec = {
  id: 'ballpark',
  theme: { bg: '#7c2d12', panel: '#9a3412', accent: '#fde047', ink: '#fff7ed' },
  words: (l) => pickStrings(STRINGS, l),
  fresh: true,
  make,
};
