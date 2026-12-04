import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { palette, prepareContext, roundRectPath } from '../shared/canvas';
import { createRng } from '../shared/math';
import { beep, haptic } from '../shared/sound';
import { toDifficulty } from '../shared/difficulty';
import { createMinesState, flagsLeft, reveal, toggleFlag, type MinesState } from './logic';
import { pickStrings } from '../shared/i18n';
import { STRINGS } from './strings';

export const W = 360;
export const H = 620;
const TOP = 52;
const MODE = { y: H - 52, h: 40 };
const LONG_PRESS = 0.38;
const NUM_COLORS = ['', '#60a5fa', '#4ade80', '#f87171', '#c084fc', '#fbbf24', '#2dd4bf', '#f472b6', '#e2e8f0'];

const fmtTime = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;

function drawFlag(g: CanvasRenderingContext2D, x: number, y: number, size: number): void {
  g.strokeStyle = '#e2e8f0';
  g.lineWidth = Math.max(1.5, size * 0.07);
  g.beginPath();
  g.moveTo(x - size * 0.12, y + size * 0.3);
  g.lineTo(x - size * 0.12, y - size * 0.3);
  g.stroke();
  g.fillStyle = '#f87171';
  g.beginPath();
  g.moveTo(x - size * 0.1, y - size * 0.3);
  g.lineTo(x + size * 0.28, y - size * 0.14);
  g.lineTo(x - size * 0.1, y + 0.02 * size);
  g.fill();
}

function drawMine(g: CanvasRenderingContext2D, x: number, y: number, size: number): void {
  g.strokeStyle = '#0f172a';
  g.lineWidth = Math.max(1.5, size * 0.07);
  g.beginPath();
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 4;
    g.moveTo(x - Math.cos(a) * size * 0.34, y - Math.sin(a) * size * 0.34);
    g.lineTo(x + Math.cos(a) * size * 0.34, y + Math.sin(a) * size * 0.34);
  }
  g.stroke();
  g.fillStyle = '#0f172a';
  g.beginPath();
  g.arc(x, y, size * 0.24, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = 'rgba(255,255,255,0.7)';
  g.beginPath();
  g.arc(x - size * 0.08, y - size * 0.08, size * 0.06, 0, Math.PI * 2);
  g.fill();
}

export default function createMines(ctx: GameContext): Game {
  const S = pickStrings(STRINGS, ctx.locale());
  const rng = createRng();
  let s: MinesState = createMinesState(rng, toDifficulty(ctx.variant()));
  let flagMode = false;
  let press: { i: number; t: number; done: boolean; x: number; y: number } | null = null;
  let cursor = 0;
  let keyboard = false;
  let ripple: { cells: Map<number, number>; t: number } | null = null;
  let endT = -1;

  const geom = () => {
    const cell = Math.floor(Math.min((W - 12) / s.cols, (MODE.y - TOP - 10) / s.rows));
    const bx = (W - cell * s.cols) / 2;
    return { cell, bx, by: TOP };
  };
  const status = () => ctx.onStatus?.(S.status(flagsLeft(s)));

  const doReveal = (i: number) => {
    const res = reveal(s, i);
    const sound = ctx.settings.sound;
    if (res.boom) {
      beep(sound, 90, 500, 'sawtooth');
      haptic(ctx.settings.vibration, [60, 40, 120]);
      endT = 0;
    } else if (res.opened.length) {
      beep(sound, 440 + Math.min(res.opened.length, 30) * 10, 40, 'triangle');
      // Opened cells fade in outwards from the tap.
      const cx = i % s.cols;
      const cy = Math.floor(i / s.cols);
      const m = new Map<number, number>();
      for (const j of res.opened) m.set(j, Math.hypot((j % s.cols) - cx, Math.floor(j / s.cols) - cy) * 0.025);
      ripple = { cells: m, t: 0 };
      if (res.won) {
        beep(sound, 988, 300, 'triangle');
        haptic(ctx.settings.vibration, [20, 40, 20, 40, 40]);
        endT = 0;
      }
    }
    ctx.onScore(s.score);
    status();
  };

  const doFlag = (i: number) => {
    if (toggleFlag(s, i)) {
      beep(ctx.settings.sound, s.flag[i] ? 660 : 330, 30, 'square');
      haptic(ctx.settings.vibration, 15);
      status();
    }
  };

  const update = (dt: number) => {
    if (s.started && !s.lost && !s.won) s.time += dt;
    if (ripple) {
      ripple.t += dt;
      if (ripple.t > 1) ripple = null;
    }
    // Long press flags (or digs, in flag mode).
    if (press && !press.done) {
      press.t += dt;
      if (press.t >= LONG_PRESS) {
        press.done = true;
        if (flagMode) doReveal(press.i);
        else doFlag(press.i);
      }
    }
    if (endT >= 0) {
      endT += dt;
      if (endT > 1.4) {
        endT = -1;
        loop.stop();
        render();
        ctx.onGameOver(s.score);
      }
    }
  };

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    g.fillStyle = palette.bg;
    g.fillRect(0, 0, W, H);
    const { cell, bx, by } = geom();

    drawFlag(g, bx + 12, 26, 26);
    g.fillStyle = palette.text;
    g.font = '700 18px ui-monospace, Menlo, monospace';
    g.textAlign = 'left';
    g.fillText(String(flagsLeft(s)), bx + 28, 32);
    g.textAlign = 'right';
    g.fillStyle = palette.muted;
    g.fillText(fmtTime(s.time), W - bx, 32);
    if (s.won || s.lost) {
      g.textAlign = 'center';
      g.fillStyle = s.won ? palette.amber : palette.red;
      g.fillText(s.won ? S.cleared : S.boom, W / 2, 32);
    }

    const n = s.cols * s.rows;
    for (let i = 0; i < n; i++) {
      const x = bx + (i % s.cols) * cell;
      const y = by + Math.floor(i / s.cols) * cell;
      const delay = ripple?.cells.get(i);
      const shownOpen = s.open[i] && (delay === undefined || ripple!.t >= delay);
      if (!shownOpen) {
        const grad = g.createLinearGradient(x, y, x, y + cell);
        grad.addColorStop(0, '#41639a');
        grad.addColorStop(1, '#2c4a7c');
        g.fillStyle = grad;
        roundRectPath(g, x + 1, y + 1, cell - 2, cell - 2, cell * 0.16);
        g.fill();
        if (press && press.i === i && !press.done) {
          g.fillStyle = `rgba(255,255,255,${0.1 + 0.3 * (press.t / LONG_PRESS)})`;
          g.fill();
        }
        if (s.flag[i]) drawFlag(g, x + cell / 2, y + cell / 2, cell);
        else if (s.lost && s.mine[i]) drawMine(g, x + cell / 2, y + cell / 2, cell);
        if (s.lost && s.flag[i] && !s.mine[i]) {
          g.strokeStyle = palette.red;
          g.lineWidth = 2;
          g.beginPath();
          g.moveTo(x + cell * 0.2, y + cell * 0.2);
          g.lineTo(x + cell * 0.8, y + cell * 0.8);
          g.stroke();
        }
        continue;
      }
      g.fillStyle = i === s.boom ? '#dc2626' : '#0e1a3a';
      g.fillRect(x + 0.5, y + 0.5, cell - 1, cell - 1);
      if (s.mine[i]) drawMine(g, x + cell / 2, y + cell / 2, cell);
      else if (s.count[i]) {
        g.fillStyle = NUM_COLORS[s.count[i]!]!;
        g.font = `800 ${Math.round(cell * 0.56)}px ui-monospace, Menlo, monospace`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(String(s.count[i]), x + cell / 2, y + cell / 2 + 1);
        g.textBaseline = 'alphabetic';
      }
    }
    if (keyboard) {
      g.strokeStyle = palette.amber;
      g.lineWidth = 2.5;
      g.strokeRect(bx + (cursor % s.cols) * cell + 1, by + Math.floor(cursor / s.cols) * cell + 1, cell - 2, cell - 2);
    }

    // Dig / Flag switch.
    const half = (W - 2 * bx) / 2;
    [0, 1].forEach((k) => {
      const on = (k === 1) === flagMode;
      g.fillStyle = on ? palette.cyan : 'rgba(255,255,255,0.08)';
      roundRectPath(g, bx + k * half + (k ? 4 : 0), MODE.y, half - 4, MODE.h, 12);
      g.fill();
      g.fillStyle = on ? '#042f2e' : palette.text;
      g.font = '700 15px system-ui, sans-serif';
      g.textAlign = 'center';
      g.fillText(k ? S.flag : S.dig, bx + k * half + half / 2, MODE.y + 26);
    });
    if (!s.started) {
      g.fillStyle = palette.muted;
      g.font = '13px system-ui, sans-serif';
      g.fillText(S.start, W / 2, MODE.y - 8);
    }
  };

  const loop = createLoop(update, render);

  const reset = () => {
    loop.stop();
    s = createMinesState(rng, toDifficulty(ctx.variant()));
    press = null;
    ripple = null;
    endT = -1;
    flagMode = false;
    cursor = Math.floor(s.rows / 2) * s.cols + Math.floor(s.cols / 2);
    ctx.onScore(0);
    status();
    render();
  };
  reset();

  if (import.meta.env.DEV) {
    // Dev-only hook for scripts and tests; stripped from production builds.
    (window as unknown as { __minesState?: () => MinesState }).__minesState = () => s;
  }

  const cellAt = (x: number, y: number) => {
    const { cell, bx, by } = geom();
    const c = Math.floor((x - bx) / cell);
    const r = Math.floor((y - by) / cell);
    return c >= 0 && c < s.cols && r >= 0 && r < s.rows ? r * s.cols + c : -1;
  };

  return {
    start: () => loop.start(),
    pause() {
      press = null;
      loop.stop();
    },
    resume: () => loop.start(),
    reset,
    resize: render,
    handleInput(action: InputAction) {
      if (endT >= 0 || s.won || s.lost) return;
      if (action.type === 'pointer') {
        const { x, y } = action;
        if (action.phase === 'down') {
          keyboard = false;
          if (y >= MODE.y && y <= MODE.y + MODE.h) {
            flagMode = x > W / 2;
            beep(ctx.settings.sound, 500, 20, 'square');
            return;
          }
          const i = cellAt(x, y);
          if (i >= 0) press = { i, t: 0, done: false, x, y };
          return;
        }
        if (!press) return;
        if (action.phase === 'move') {
          if (Math.hypot(x - press.x, y - press.y) > 14) press = null;
          return;
        }
        const p = press;
        press = null;
        if (p.done) return;
        if (flagMode && !s.open[p.i]) doFlag(p.i);
        else doReveal(p.i);
        return;
      }
      if (action.type === 'direction') {
        if (!action.pressed) return;
        keyboard = true;
        const c = cursor % s.cols;
        const r = Math.floor(cursor / s.cols);
        const d = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[action.dir];
        cursor = ((r + d[1]! + s.rows) % s.rows) * s.cols + ((c + d[0]! + s.cols) % s.cols);
        return;
      }
      if (action.type === 'primary') {
        if (!keyboard) {
          keyboard = true;
          return;
        }
        doReveal(cursor);
        return;
      }
      if (action.type === 'digit' && action.value === 0) {
        keyboard = true;
        doFlag(cursor);
      }
    },
    dispose: () => loop.stop(),
  };
}
