import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { palette, prepareContext } from '../shared/canvas';
import { beep, haptic } from '../shared/sound';
import { pickStrings } from '../shared/i18n';
import { createRng } from '../shared/math';
import { drawButton, hit, type Btn } from '../shared/ui';
import type { Difficulty } from '../shared/difficulty';
import { allOff, generate, points, press, solve, type Board } from './logic';
import { STRINGS } from './strings';

export const W = 360;
export const H = 540;
const GY = 70;
const SPAN = 320;
const HINT_BTN: Btn = { x: 24, y: H - 64, w: 148, h: 46 };
const RESET_BTN: Btn = { x: W - 172, y: H - 64, w: 148, h: 46 };

export default function createBlackout(ctx: GameContext): Game {
  let S = pickStrings(STRINGS, ctx.locale());
  const rng = createRng();
  let level: Difficulty = 'normal';
  let b: Board = generate(level, rng);
  let start: boolean[] = [];
  let lights: boolean[] = [];
  /** Brightness per cell, eased towards on/off for a soft fade. */
  let glow: number[] = [];
  let cursor = 0;
  let showCursor = false;
  let hintCell = -1;
  let moves = 0;
  let hints = 0;
  let done = false;
  let doneT = 0;
  let score = 0;

  const status = () => ctx.onStatus?.(S.status(level, b.par));
  const cellSize = () => SPAN / b.n;
  const gx = () => (W - SPAN) / 2;

  const tap = (i: number) => {
    if (done) return;
    press(b.n, lights, i);
    moves++;
    hintCell = -1;
    beep(ctx.settings.sound, lights[i] ? 620 : 380, 35, 'triangle', 0.03);
    if (allOff(lights)) {
      done = true;
      doneT = 0;
      score = points(level, moves, b.par, hints);
      ctx.onScore(score);
      beep(ctx.settings.sound, 988, 300, 'triangle', 0.045);
      haptic(ctx.settings.vibration, [20, 40, 20, 40, 40]);
    }
  };

  const hint = () => {
    if (done) return;
    const sol = solve(b.n, lights);
    if (!sol) return;
    const options = sol.flatMap((on, i) => (on ? [i] : []));
    if (!options.length) return;
    hintCell = options[Math.floor(rng() * options.length)]!;
    hints++;
    beep(ctx.settings.sound, 660, 60, 'triangle', 0.03);
  };

  const restart = () => {
    if (done) return;
    lights = [...start];
    moves = 0;
    hintCell = -1;
    beep(ctx.settings.sound, 300, 50, 'triangle', 0.03);
  };

  const update = (dt: number) => {
    const k = Math.min(1, dt * 14);
    for (let i = 0; i < glow.length; i++) glow[i]! += ((lights[i] ? 1 : 0) - glow[i]!) * k;
    if (done) {
      doneT += dt;
      if (doneT > 1.6) {
        loop.stop();
        render();
        ctx.onShareText?.(S.share(level, moves, b.par, hints));
        ctx.onGameOver(score);
      }
    }
  };

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    g.fillStyle = palette.bg;
    g.fillRect(0, 0, W, H);
    const n = b.n;
    const cs = cellSize();
    const x0 = gx();

    g.textBaseline = 'middle';
    g.textAlign = 'left';
    g.fillStyle = palette.text;
    g.font = '800 16px system-ui, sans-serif';
    g.fillText(S.moves(moves), 20, 26);
    g.textAlign = 'right';
    g.fillStyle = palette.muted;
    g.font = '600 13px system-ui, sans-serif';
    g.fillText(S.par(b.par), W - 20, 26);
    g.textAlign = 'center';
    g.fillStyle = done ? palette.amber : palette.muted;
    g.font = done ? '800 15px system-ui, sans-serif' : '13px system-ui, sans-serif';
    g.fillText(done ? S.solved : S.goal, W / 2, 50);

    const pad = Math.max(4, cs * 0.08);
    for (let i = 0; i < n * n; i++) {
      const x = x0 + (i % n) * cs + pad;
      const y = GY + Math.floor(i / n) * cs + pad;
      const s = cs - pad * 2;
      const v = glow[i] ?? 0;
      g.save();
      if (v > 0.05) {
        g.shadowColor = `rgba(251,191,36,${0.7 * v})`;
        g.shadowBlur = 18 * v;
      }
      // Off: deep slate; on: warm amber.
      const r = Math.round(30 + (251 - 30) * v);
      const gg = Math.round(41 + (191 - 41) * v);
      const bl = Math.round(59 + (36 - 59) * v);
      g.fillStyle = `rgb(${r},${gg},${bl})`;
      g.beginPath();
      g.roundRect(x, y, s, s, s * 0.2);
      g.fill();
      g.restore();
      if (i === hintCell) {
        g.strokeStyle = '#2dd4bf';
        g.lineWidth = 3;
        g.setLineDash([5, 4]);
        g.beginPath();
        g.roundRect(x - 2, y - 2, s + 4, s + 4, s * 0.22);
        g.stroke();
        g.setLineDash([]);
      }
      if (showCursor && i === cursor) {
        g.strokeStyle = palette.text;
        g.lineWidth = 2;
        g.beginPath();
        g.roundRect(x - 4, y - 4, s + 8, s + 8, s * 0.24);
        g.stroke();
      }
    }

    drawButton(g, HINT_BTN, S.hint, { state: done ? 'disabled' : 'normal', font: '700 15px system-ui, sans-serif', key: '1' });
    drawButton(g, RESET_BTN, S.restart, { state: done || !moves ? 'disabled' : 'normal', font: '700 15px system-ui, sans-serif', key: '2' });
    g.textBaseline = 'alphabetic';
  };

  const loop = createLoop(update, render);

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    const v = ctx.variant();
    level = v === 'easy' || v === 'hard' ? v : 'normal';
    b = generate(level, rng);
    start = [...b.lights];
    lights = [...b.lights];
    glow = lights.map((l) => (l ? 1 : 0));
    cursor = Math.floor((b.n * b.n) / 2);
    showCursor = false;
    hintCell = -1;
    moves = 0;
    hints = 0;
    done = false;
    doneT = 0;
    score = 0;
    ctx.onScore(0);
    status();
    render();
  };
  reset();

  if (import.meta.env.DEV) {
    (window as unknown as { __blackout?: () => { b: Board; lights: boolean[] } }).__blackout = () => ({ b, lights });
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
        showCursor = false;
        if (hit(HINT_BTN, a.x, a.y)) return hint();
        if (hit(RESET_BTN, a.x, a.y)) return restart();
        const cs = cellSize();
        const c = Math.floor((a.x - gx()) / cs);
        const r = Math.floor((a.y - GY) / cs);
        if (c >= 0 && c < b.n && r >= 0 && r < b.n) {
          cursor = r * b.n + c;
          tap(cursor);
        }
      } else if (a.type === 'direction' && a.pressed) {
        showCursor = true;
        const n = b.n;
        const r = Math.floor(cursor / n);
        const c = cursor % n;
        if (a.dir === 'up') cursor = ((r + n - 1) % n) * n + c;
        else if (a.dir === 'down') cursor = ((r + 1) % n) * n + c;
        else if (a.dir === 'left') cursor = r * n + ((c + n - 1) % n);
        else cursor = r * n + ((c + 1) % n);
      } else if (a.type === 'primary') {
        if (!showCursor) showCursor = true;
        else tap(cursor);
      } else if (a.type === 'digit' && a.value === 1) hint();
      else if (a.type === 'digit' && a.value === 2) restart();
    },
    dispose: () => loop.stop(),
  };
}
