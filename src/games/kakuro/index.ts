import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { palette, prepareContext } from '../shared/canvas';
import { beep, haptic } from '../shared/sound';
import { pickStrings } from '../shared/i18n';
import { createRng } from '../shared/math';
import { drawButton, hit, type Btn } from '../shared/ui';
import type { Difficulty } from '../shared/difficulty';
import { combos, conflicts, digitsOf, generate, points, solved, type Puzzle } from './logic';
import { STRINGS } from './strings';

export const W = 360;
export const H = 600;
const GY = 50;
const PAD_Y = 448;

const padButtons = (): { btn: Btn; value: number }[] => {
  const out: { btn: Btn; value: number }[] = [];
  const w = 62;
  const gap = 6;
  const x0 = (W - (5 * w + 4 * gap)) / 2;
  for (let k = 0; k < 10; k++) {
    const r = Math.floor(k / 5);
    const c = k % 5;
    out.push({ btn: { x: x0 + c * (w + gap), y: PAD_Y + r * 50, w, h: 44 }, value: k < 9 ? k + 1 : 0 });
  }
  return out;
};
const PAD = padButtons();
const HINT_BTN: Btn = { x: W / 2 - 60, y: PAD_Y + 102, w: 120, h: 40 };

export default function createKakuro(ctx: GameContext): Game {
  let S = pickStrings(STRINGS, ctx.locale());
  const rng = createRng();
  let level: Difficulty = 'normal';
  let p: Puzzle = generate(level, rng);
  let grid: number[] = [];
  let sel = -1;
  let cell = 40;
  let gx = 0;
  let hints = 0;
  let time = 0;
  let done = false;
  let doneT = 0;
  let score = 0;
  let bad = new Set<number>();

  const status = () => ctx.onStatus?.(S.status(level));
  const editable = (i: number) => p.white[i] && !p.givens[i];

  const firstEmpty = () => {
    const i = p.white.findIndex((w, k) => w && !p.givens[k] && !grid[k]);
    return i >= 0 ? i : p.white.findIndex((w, k) => w && !p.givens[k]);
  };

  const after = () => {
    bad = conflicts(p, grid);
    if (!done && solved(p, grid)) {
      done = true;
      doneT = 0;
      score = points(level, time, hints);
      ctx.onScore(score);
      beep(ctx.settings.sound, 988, 300, 'triangle', 0.045);
      haptic(ctx.settings.vibration, [20, 40, 20, 40, 40]);
    }
  };

  const put = (v: number) => {
    if (done || sel < 0 || !editable(sel)) return;
    grid[sel] = v;
    beep(ctx.settings.sound, v ? 420 + v * 30 : 220, 25, 'triangle', 0.03);
    after();
  };

  const hint = () => {
    if (done) return;
    let i = sel >= 0 && editable(sel) && grid[sel] !== p.solution[sel] ? sel : -1;
    if (i < 0) {
      const pool = p.white.flatMap((w, k) => (w && !p.givens[k] && grid[k] !== p.solution[k] ? [k] : []));
      if (!pool.length) return;
      i = pool[Math.floor(rng() * pool.length)]!;
    }
    grid[i] = p.solution[i]!;
    sel = i;
    hints++;
    beep(ctx.settings.sound, 660, 60, 'triangle', 0.03);
    after();
  };

  /** Next editable cell from `from` in a direction (wrapping). */
  const step = (from: number, dr: number, dc: number) => {
    const n = p.n;
    let r = Math.floor(from / n);
    let c = from % n;
    for (let k = 0; k < n * n; k++) {
      c += dc;
      r += dr;
      if (c >= n) {
        c = 0;
        r++;
      } else if (c < 0) {
        c = n - 1;
        r--;
      }
      if (r >= n) r = 0;
      if (r < 0) r = n - 1;
      const i = r * n + c;
      if (p.white[i]) return i;
    }
    return from;
  };

  const comboText = (runIndex: number) => {
    if (runIndex < 0) return '';
    const run = p.runs[runIndex]!;
    let used = 0;
    for (const j of run.cells) if (grid[j]) used |= 1 << grid[j]!;
    const list = combos(run.sum, run.cells.length).filter((c) => (c & used) === used);
    const shown = list.slice(0, 4).map((c) => digitsOf(c).join(''));
    return `${run.across ? S.across : S.down} ${run.sum}/${run.cells.length}: ${shown.join(' · ')}${list.length > 4 ? ' …' : ''}${list.length ? '' : '—'}`;
  };

  const update = (dt: number) => {
    if (!done) time += dt;
    else {
      doneT += dt;
      if (doneT > 1.8) {
        loop.stop();
        render();
        ctx.onShareText?.(S.share(level, Math.round(time), hints));
        ctx.onGameOver(score);
      }
    }
  };

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    g.fillStyle = palette.bg;
    g.fillRect(0, 0, W, H);
    const n = p.n;

    g.textBaseline = 'middle';
    g.font = '800 16px ui-monospace, Menlo, monospace';
    g.textAlign = 'left';
    g.fillStyle = palette.text;
    const s = Math.floor(time);
    g.fillText(`${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`, 16, 22);
    g.textAlign = 'right';
    g.fillStyle = palette.muted;
    g.font = '600 13px system-ui, sans-serif';
    g.fillText(S.hintsUsed(hints), W - 16, 22);
    if (done) {
      g.textAlign = 'center';
      g.fillStyle = palette.amber;
      g.font = '800 15px system-ui, sans-serif';
      g.fillText(S.solved, W / 2, 22);
    }

    const runsHere = sel >= 0 ? p.runOf[sel]! : [-1, -1];
    const lit = new Set<number>();
    for (const r of runsHere) if (r >= 0) p.runs[r]!.cells.forEach((i) => lit.add(i));
    for (let i = 0; i < n * n; i++) {
      const x = gx + (i % n) * cell;
      const y = GY + Math.floor(i / n) * cell;
      if (!p.white[i]) {
        g.fillStyle = '#1e293b';
        g.fillRect(x, y, cell, cell);
        const across = p.runs.find((r) => r.across && r.clue === i);
        const down = p.runs.find((r) => !r.across && r.clue === i);
        if (across || down) {
          g.strokeStyle = '#475569';
          g.lineWidth = 1;
          g.beginPath();
          g.moveTo(x, y);
          g.lineTo(x + cell, y + cell);
          g.stroke();
          g.font = `700 ${Math.round(cell * 0.3)}px ui-monospace, Menlo, monospace`;
          const litRun = (r: typeof across) => r && runsHere.includes(p.runs.indexOf(r));
          if (across) {
            g.fillStyle = litRun(across) ? palette.amber : '#e2e8f0';
            g.textAlign = 'right';
            g.fillText(String(across.sum), x + cell - 4, y + cell * 0.28);
          }
          if (down) {
            g.fillStyle = litRun(down) ? palette.amber : '#e2e8f0';
            g.textAlign = 'left';
            g.fillText(String(down.sum), x + 4, y + cell * 0.74);
          }
        }
        continue;
      }
      g.fillStyle = i === sel ? '#fde68a' : lit.has(i) ? '#e0f2fe' : '#f8fafc';
      g.fillRect(x, y, cell, cell);
      const v = grid[i]!;
      if (v) {
        g.fillStyle = bad.has(i) ? '#dc2626' : p.givens[i] ? '#475569' : done ? '#0f766e' : '#1e3a8a';
        g.font = `${p.givens[i] ? 800 : 700} ${Math.round(cell * 0.56)}px system-ui, sans-serif`;
        g.textAlign = 'center';
        g.fillText(String(v), x + cell / 2, y + cell / 2 + 1);
      }
    }
    g.strokeStyle = '#334155';
    g.lineWidth = 1;
    for (let k = 0; k <= n; k++) {
      g.beginPath();
      g.moveTo(gx + k * cell, GY);
      g.lineTo(gx + k * cell, GY + n * cell);
      g.moveTo(gx, GY + k * cell);
      g.lineTo(gx + n * cell, GY + k * cell);
      g.stroke();
    }

    // Helper: the combinations still possible for the selected cell's runs.
    g.textAlign = 'center';
    g.font = '600 12px ui-monospace, Menlo, monospace';
    g.fillStyle = palette.muted;
    const helpY = GY + n * cell + 20;
    if (sel >= 0) {
      g.fillText(comboText(runsHere[0]!), W / 2, helpY);
      g.fillText(comboText(runsHere[1]!), W / 2, helpY + 18);
    } else {
      g.font = '13px system-ui, sans-serif';
      g.fillText(S.goal, W / 2, helpY + 8);
    }

    for (const { btn, value } of PAD) drawButton(g, btn, value ? String(value) : '⌫', { state: done || sel < 0 || !editable(sel) ? 'disabled' : 'normal', font: '700 20px system-ui, sans-serif' });
    drawButton(g, HINT_BTN, S.hint, { state: done ? 'disabled' : 'normal', font: '700 15px system-ui, sans-serif' });
    g.textBaseline = 'alphabetic';
  };

  const loop = createLoop(update, render);

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    const v = ctx.variant();
    level = v === 'easy' || v === 'hard' ? v : 'normal';
    p = generate(level, rng);
    cell = Math.min(48, Math.floor(344 / p.n));
    gx = Math.round((W - p.n * cell) / 2);
    grid = p.solution.map((d, i) => (p.givens[i] ? d : 0));
    sel = firstEmpty();
    hints = 0;
    time = 0;
    done = false;
    doneT = 0;
    score = 0;
    bad = new Set();
    ctx.onScore(0);
    status();
    render();
  };
  reset();

  if (import.meta.env.DEV) {
    (window as unknown as { __kakuro?: () => { p: Puzzle; grid: number[]; sel: number } }).__kakuro = () => ({ p, grid, sel });
  }

  return {
    start: () => loop.start(),
    pause: () => loop.stop(),
    resume: () => loop.start(),
    reset,
    resize: render,
    handleInput(a: InputAction) {
      if (done) return;
      if (a.type === 'pointer') {
        if (a.phase !== 'down') return;
        const key = PAD.find((b) => hit(b.btn, a.x, a.y));
        if (key) return put(key.value);
        if (hit(HINT_BTN, a.x, a.y)) return hint();
        const c = Math.floor((a.x - gx) / cell);
        const r = Math.floor((a.y - GY) / cell);
        if (c >= 0 && c < p.n && r >= 0 && r < p.n && p.white[r * p.n + c]) {
          sel = r * p.n + c;
          beep(ctx.settings.sound, 500, 12, 'square', 0.015);
        }
      } else if (a.type === 'direction' && a.pressed) {
        if (sel < 0) sel = firstEmpty();
        else sel = step(sel, a.dir === 'up' ? -1 : a.dir === 'down' ? 1 : 0, a.dir === 'left' ? -1 : a.dir === 'right' ? 1 : 0);
      } else if (a.type === 'digit') put(a.value);
      else if (a.type === 'primary') hint();
    },
    dispose: () => loop.stop(),
  };
}
