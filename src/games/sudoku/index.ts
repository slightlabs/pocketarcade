import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { palette, prepareContext, roundRectPath } from '../shared/canvas';
import { createRng } from '../shared/math';
import { beep, haptic } from '../shared/sound';
import { toDifficulty } from '../shared/difficulty';
import { dailyRng } from '../shared/daily';
import { createSudokuState, enter, hint, MAX_MISTAKES, placedCount, undo, type SudokuState } from './logic';
import { pickStrings } from '../shared/i18n';
import { STRINGS } from './strings';

export const W = 360;
export const H = 590;
const CELL = 38;
const GX = (W - CELL * 9) / 2;
const GY = 46;
const TOOL_Y = GY + CELL * 9 + 14;
const TOOL_H = 48;
const PAD_Y = TOOL_Y + TOOL_H + 12;
const PAD_H = 62;
const TOOLS = ['undo', 'erase', 'notes', 'hint'] as const;
const TOOL_W = (W - GX * 2 - 3 * 8) / 4;
const toolX = (k: number) => GX + k * (TOOL_W + 8);
const PAD_W = (W - GX * 2 - 8 * 4) / 9;
const padX = (k: number) => GX + k * (PAD_W + 4);

const fmtTime = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
const inside = (x: number, y: number, rx: number, ry: number, rw: number, rh: number) =>
  x >= rx && x <= rx + rw && y >= ry && y <= ry + rh;

export default function createSudoku(ctx: GameContext): Game {
  const S = pickStrings(STRINGS, ctx.locale());
  const rng = createRng();
  let s: SudokuState = createSudokuState(ctx.daily ? dailyRng(ctx.daily, 'sudoku') : rng, toDifficulty(ctx.variant()));
  let flash: { cells: number[]; t: number } | null = null;
  let shake = 0;
  let endT = -1;

  const status = () => ctx.onStatus?.(S.status(s.mistakes, MAX_MISTAKES, s.hints));

  /** Rows, columns and boxes through cell i that are now complete. */
  const completedUnits = (i: number): number[] => {
    const r = Math.floor(i / 9);
    const c = i % 9;
    const b = Math.floor(r / 3) * 3 + Math.floor(c / 3);
    const units = [
      Array.from({ length: 9 }, (_, k) => r * 9 + k),
      Array.from({ length: 9 }, (_, k) => k * 9 + c),
      Array.from({ length: 9 }, (_, k) => (Math.floor(b / 3) * 3 + Math.floor(k / 3)) * 9 + (b % 3) * 3 + (k % 3)),
    ];
    return units.filter((u) => u.every((j) => s.values[j] === s.solution[j])).flat();
  };

  const play = (v: number) => {
    const i = s.selected;
    const r = enter(s, v);
    const sound = ctx.settings.sound;
    if (r === 'correct' || r === 'solved') {
      beep(sound, 520 + v * 30, 50, 'triangle');
      const cells = completedUnits(i);
      if (cells.length) {
        flash = { cells, t: 0 };
        beep(sound, 880, 120, 'triangle');
      }
    } else if (r === 'wrong' || r === 'failed') {
      beep(sound, 140, 160, 'sawtooth');
      haptic(ctx.settings.vibration, 40);
      shake = 0.3;
    } else if (r === 'note' || r === 'cleared') beep(sound, 380, 20, 'square');
    afterChange();
  };

  const afterChange = () => {
    ctx.onScore(s.score);
    status();
    if ((s.done || s.failed) && endT < 0) {
      endT = 0;
      if (s.done) {
        beep(ctx.settings.sound, 988, 300, 'triangle');
        haptic(ctx.settings.vibration, [20, 40, 20, 40, 40]);
      }
    }
  };

  const update = (dt: number) => {
    if (!s.done && !s.failed) s.time += dt;
    if (flash) {
      flash.t += dt;
      if (flash.t > 0.6) flash = null;
    }
    shake = Math.max(0, shake - dt);
    if (endT >= 0) {
      endT += dt;
      if (endT > 1.6) {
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

    g.font = '600 14px system-ui, sans-serif';
    g.textAlign = 'left';
    g.fillStyle = s.mistakes ? palette.red : palette.muted;
    g.fillText(S.mistakes(s.mistakes, MAX_MISTAKES), GX, 30);
    g.textAlign = 'right';
    g.fillStyle = palette.muted;
    g.fillText(fmtTime(s.time), W - GX, 30);

    // Cells.
    const sel = s.selected;
    const selVal = sel >= 0 ? s.values[sel] : 0;
    const sr = Math.floor(sel / 9);
    const sc = sel % 9;
    const sb = Math.floor(sr / 3) * 3 + Math.floor(sc / 3);
    const flashSet = new Set(flash?.cells ?? []);
    const shakeX = shake > 0 && !ctx.settings.reducedMotion ? Math.sin(shake * 70) * 3 : 0;
    for (let i = 0; i < 81; i++) {
      const r = Math.floor(i / 9);
      const c = i % 9;
      const b = Math.floor(r / 3) * 3 + Math.floor(c / 3);
      const x = GX + c * CELL;
      const y = GY + r * CELL;
      let fill = '#f1f5f9';
      if (sel >= 0 && (r === sr || c === sc || b === sb)) fill = '#dbe7f5';
      if (selVal && s.values[i] === selVal) fill = '#b9d4f3';
      if (i === sel) fill = '#8fc1f0';
      if (flashSet.has(i)) {
        const k = 1 - flash!.t / 0.6;
        fill = `rgba(45,212,191,${0.35 + 0.5 * k})`;
      }
      g.fillStyle = fill;
      g.fillRect(x, y, CELL, CELL);
      const v = s.values[i]!;
      if (v) {
        g.font = s.given[i] ? '700 22px system-ui, sans-serif' : '600 22px system-ui, sans-serif';
        g.fillStyle = s.wrong[i] ? '#dc2626' : s.given[i] ? '#0f172a' : '#1d4ed8';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(String(v), x + CELL / 2 + (s.wrong[i] && i === sel ? shakeX : 0), y + CELL / 2 + 1);
      } else if (s.notes[i]) {
        g.font = '600 10px system-ui, sans-serif';
        g.fillStyle = '#475569';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        for (let n = 1; n <= 9; n++) {
          if (!(s.notes[i]! & (1 << n))) continue;
          g.fillText(String(n), x + 7 + ((n - 1) % 3) * 12, y + 7 + Math.floor((n - 1) / 3) * 12);
        }
      }
      g.textBaseline = 'alphabetic';
    }
    // Grid lines: thin for cells, thick for boxes.
    g.strokeStyle = '#94a3b8';
    g.lineWidth = 1;
    g.beginPath();
    for (let k = 1; k < 9; k++) {
      if (k % 3 === 0) continue;
      g.moveTo(GX + k * CELL, GY);
      g.lineTo(GX + k * CELL, GY + 9 * CELL);
      g.moveTo(GX, GY + k * CELL);
      g.lineTo(GX + 9 * CELL, GY + k * CELL);
    }
    g.stroke();
    g.strokeStyle = '#1e293b';
    g.lineWidth = 2.5;
    g.beginPath();
    for (let k = 0; k <= 9; k += 3) {
      g.moveTo(GX + k * CELL, GY);
      g.lineTo(GX + k * CELL, GY + 9 * CELL);
      g.moveTo(GX, GY + k * CELL);
      g.lineTo(GX + 9 * CELL, GY + k * CELL);
    }
    g.stroke();

    // Tools.
    const labels: Record<(typeof TOOLS)[number], [string, string]> = {
      undo: ['↶', S.undo],
      erase: ['⌫', S.erase],
      notes: ['✎', s.notesMode ? S.notesOn : S.notes],
      hint: ['✷', S.hint],
    };
    TOOLS.forEach((t, k) => {
      const on = t === 'notes' && s.notesMode;
      g.fillStyle = on ? palette.cyan : 'rgba(255,255,255,0.08)';
      roundRectPath(g, toolX(k), TOOL_Y, TOOL_W, TOOL_H, 12);
      g.fill();
      g.fillStyle = on ? '#042f2e' : palette.text;
      g.textAlign = 'center';
      g.font = '18px system-ui, sans-serif';
      g.fillText(labels[t][0], toolX(k) + TOOL_W / 2, TOOL_Y + 22);
      g.font = '600 12px system-ui, sans-serif';
      g.fillText(labels[t][1], toolX(k) + TOOL_W / 2, TOOL_Y + 40);
    });

    // Number pad, with how many of each digit are still to place.
    for (let v = 1; v <= 9; v++) {
      const left = 9 - placedCount(s, v);
      const x = padX(v - 1);
      g.fillStyle = left ? 'rgba(96,165,250,0.16)' : 'rgba(255,255,255,0.04)';
      roundRectPath(g, x, PAD_Y, PAD_W, PAD_H, 10);
      g.fill();
      g.textAlign = 'center';
      g.fillStyle = left ? (s.notesMode ? palette.cyan : palette.text) : 'rgba(230,237,247,0.2)';
      g.font = `${s.notesMode ? 500 : 700} 26px system-ui, sans-serif`;
      g.fillText(String(v), x + PAD_W / 2, PAD_Y + 34);
      if (left) {
        g.font = '600 11px system-ui, sans-serif';
        g.fillStyle = palette.muted;
        g.fillText(String(left), x + PAD_W / 2, PAD_Y + 53);
      }
    }

    if (endT >= 0 || ((s.done || s.failed) && !loop.running)) {
      g.fillStyle = 'rgba(2,6,23,0.6)';
      g.fillRect(0, GY + CELL * 3.5, W, CELL * 2);
      g.fillStyle = s.done ? palette.amber : palette.red;
      g.font = '800 30px ui-monospace, Menlo, monospace';
      g.textAlign = 'center';
      g.fillText(s.done ? S.solved(fmtTime(s.time)) : S.three, W / 2, GY + CELL * 4.6);
    }
  };

  const loop = createLoop(update, render);

  const reset = () => {
    loop.stop();
    s = createSudokuState(ctx.daily ? dailyRng(ctx.daily, 'sudoku') : rng, toDifficulty(ctx.variant()));
    flash = null;
    endT = -1;
    ctx.onScore(0);
    status();
    render();
  };
  reset();

  if (import.meta.env.DEV) {
    // Dev-only hook for scripts and tests; stripped from production builds.
    (window as unknown as { __sudokuState?: () => SudokuState }).__sudokuState = () => s;
  }

  const tool = (t: (typeof TOOLS)[number]) => {
    if (t === 'undo') {
      if (undo(s)) beep(ctx.settings.sound, 300, 30, 'triangle');
    } else if (t === 'erase') play(0);
    else if (t === 'notes') {
      s.notesMode = !s.notesMode;
      beep(ctx.settings.sound, s.notesMode ? 660 : 440, 30, 'square');
    } else if (hint(s) >= 0) {
      beep(ctx.settings.sound, 760, 80, 'triangle');
      const cells = completedUnits(s.selected);
      if (cells.length) flash = { cells, t: 0 };
    }
    afterChange();
  };

  return {
    start: () => loop.start(),
    pause: () => loop.stop(),
    resume: () => loop.start(),
    reset,
    resize: render,
    handleInput(action: InputAction) {
      if (endT >= 0 || s.done || s.failed) return;
      if (action.type === 'pointer') {
        if (action.phase !== 'down') return;
        const { x, y } = action;
        if (inside(x, y, GX, GY, CELL * 9, CELL * 9)) {
          s.selected = Math.floor((y - GY) / CELL) * 9 + Math.floor((x - GX) / CELL);
          return;
        }
        for (let k = 0; k < 4; k++) if (inside(x, y, toolX(k), TOOL_Y, TOOL_W, TOOL_H)) return tool(TOOLS[k]!);
        for (let v = 1; v <= 9; v++) if (inside(x, y, padX(v - 1) - 2, PAD_Y, PAD_W + 4, PAD_H)) return play(v);
        return;
      }
      if (action.type === 'digit') return play(action.value);
      if (action.type === 'primary') return tool('notes');
      if (action.type === 'direction' && action.pressed) {
        const r = Math.floor(Math.max(0, s.selected) / 9);
        const c = Math.max(0, s.selected) % 9;
        const d = { up: [-1, 0], down: [1, 0], left: [0, -1], right: [0, 1] }[action.dir];
        s.selected = ((r + d[0]! + 9) % 9) * 9 + ((c + d[1]! + 9) % 9);
      }
    },
    dispose: () => loop.stop(),
  };
}
