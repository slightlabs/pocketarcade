import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { palette, prepareContext, roundRectPath } from '../shared/canvas';
import { dailyLabel, dailySeed, parseDay } from '../shared/daily';
import { clamp, createRng } from '../shared/math';
import { beep, haptic } from '../shared/sound';
import {
  COLOR_LETTER,
  DAILY_SPECS,
  DX,
  DY,
  generatePuzzle,
  isSolved,
  type Puzzle,
  puzzlePoints,
  toggleMirror,
  trace,
  type TraceResult,
} from './logic';
import { pickStrings } from '../shared/i18n';
import { STRINGS } from './strings';

const W = 480;
const H = 480;
const PAD = 16;
const CELEBRATE_S = 1.1;

const LIGHT: Record<number, string> = {
  1: '#f87171',
  2: '#4ade80',
  4: '#60a5fa',
  3: '#fde047',
  5: '#e879f9',
  6: '#22d3ee',
  7: '#f8fafc',
};

export default function createPrism(ctx: GameContext): Game {
  const S = pickStrings(STRINGS, ctx.locale());
  // Today's puzzles, or a past day's when opened from the daily calendar.
  const today = (ctx.daily && parseDay(ctx.daily)) || new Date();
  const seed = dailySeed(today);
  const label = dailyLabel(today);

  let slot = 0;
  let puzzle: Puzzle = makePuzzle(0);
  let traced: TraceResult = trace(puzzle);
  let moves = 0;
  let total = 0;
  let results: number[] = [];
  let cursor = { x: 0, y: 0 };
  let cursorVisible = false;
  let celebrate = 0;
  let finished = false;
  let time = 0;

  function makePuzzle(i: number): Puzzle {
    return generatePuzzle(DAILY_SPECS[i]!, createRng(seed * 31 + i));
  }

  /** Spoiler-free result: one gem per puzzle (💎 par, 🔷 close, 🔹 solved). */
  const shareCard = () => {
    const gems = results.map((p) => (p >= 100 ? '💎' : p >= 80 ? '🔷' : '🔹')).join('');
    return [`PocketArcade ${S.title} · ${label}`, `${gems}  ${total}/${DAILY_SPECS.length * 100}`].join('\n');
  };

  const cellSize = () => (W - PAD * 2) / puzzle.size;

  const status = () =>
    ctx.onStatus?.(
      finished ? S.complete(label) : S.status(label, slot + 1, moves, puzzle.par),
    );

  const loadSlot = (i: number) => {
    slot = i;
    puzzle = makePuzzle(i);
    traced = trace(puzzle);
    moves = 0;
    cursor = { x: Math.floor(puzzle.size / 2), y: Math.floor(puzzle.size / 2) };
    status();
  };

  const update = (dt: number) => {
    time += dt;
    if (celebrate > 0) {
      celebrate -= dt;
      if (celebrate <= 0) {
        celebrate = 0;
        if (slot + 1 < DAILY_SPECS.length) {
          loadSlot(slot + 1);
        } else {
          finished = true;
          status();
          loop.stop();
          render();
          ctx.onShareText?.(shareCard());
          ctx.onGameOver(total);
        }
      }
    }
  };

  const toggleAt = (x: number, y: number) => {
    if (celebrate > 0 || finished) return;
    const i = y * puzzle.size + x;
    if (!toggleMirror(puzzle, i)) {
      beep(ctx.settings.sound, 180, 30);
      return;
    }
    moves++;
    traced = trace(puzzle);
    if (isSolved(puzzle, traced)) {
      const pts = puzzlePoints(moves, puzzle.par);
      total += pts;
      results.push(pts);
      ctx.onScore(total);
      celebrate = ctx.settings.reducedMotion ? 0.6 : CELEBRATE_S;
      beep(ctx.settings.sound, 660, 90, 'triangle');
      haptic(ctx.settings.vibration, [20, 40, 30]);
      setTimeout(() => beep(ctx.settings.sound, 990, 140, 'triangle'), 100);
    } else {
      beep(ctx.settings.sound, 340 + (moves % 4) * 30, 35, 'sine');
    }
    status();
  };

  const center = (cx: number, cy: number) => {
    const s = cellSize();
    return { x: PAD + cx * s, y: PAD + cy * s };
  };

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    const s = cellSize();
    g.fillStyle = '#070e22';
    g.fillRect(0, 0, W, H);

    // Grid
    for (let y = 0; y < puzzle.size; y++)
      for (let x = 0; x < puzzle.size; x++) {
        const p = center(x, y);
        g.fillStyle = (x + y) % 2 ? '#0d1a3a' : '#0f1f45';
        g.fillRect(p.x, p.y, s, s);
      }

    // Beams: additive blending so overlapping light mixes visually.
    g.save();
    g.globalCompositeOperation = 'lighter';
    g.lineCap = 'round';
    g.lineJoin = 'round';
    for (const beam of traced.beams) {
      const col = LIGHT[beam.color]!;
      for (const [width, alpha] of [
        [s * 0.32, 0.18],
        [s * 0.14, 0.45],
        [s * 0.05, 1],
      ] as const) {
        g.strokeStyle = col;
        g.globalAlpha = alpha;
        g.lineWidth = width;
        g.beginPath();
        beam.points.forEach((pt, k) => {
          const px = PAD + pt.x * s;
          const py = PAD + pt.y * s;
          if (k === 0) g.moveTo(px, py);
          else g.lineTo(px, py);
        });
        g.stroke();
      }
    }
    g.restore();

    // Pieces
    puzzle.cells.forEach((cell, i) => {
      const x = i % puzzle.size;
      const y = Math.floor(i / puzzle.size);
      const p = center(x, y);
      const cx = p.x + s / 2;
      const cy = p.y + s / 2;
      if (cell.kind === 'emitter') {
        g.fillStyle = '#1b2b55';
        roundRectPath(g, p.x + s * 0.18, p.y + s * 0.18, s * 0.64, s * 0.64, 6);
        g.fill();
        g.fillStyle = LIGHT[cell.color]!;
        const dx = DX[cell.dir]!;
        const dy = DY[cell.dir]!;
        g.beginPath();
        g.moveTo(cx + dx * s * 0.26, cy + dy * s * 0.26);
        g.lineTo(cx - dy * s * 0.18 - dx * s * 0.12, cy + dx * s * 0.18 - dy * s * 0.12);
        g.lineTo(cx + dy * s * 0.18 - dx * s * 0.12, cy - dx * s * 0.18 - dy * s * 0.12);
        g.closePath();
        g.fill();
      } else if (cell.kind === 'mirror') {
        const r = s * 0.36;
        g.strokeStyle = '#cbd5e1';
        g.lineWidth = Math.max(4, s * 0.09);
        g.lineCap = 'round';
        g.beginPath();
        if (cell.slash) {
          g.moveTo(cx - r, cy + r);
          g.lineTo(cx + r, cy - r);
        } else {
          g.moveTo(cx - r, cy - r);
          g.lineTo(cx + r, cy + r);
        }
        g.stroke();
        // Pivot dot shows it can turn.
        g.fillStyle = palette.muted;
        g.beginPath();
        g.arc(cx, cy, s * 0.06, 0, Math.PI * 2);
        g.fill();
      } else if (cell.kind === 'target') {
        const got = traced.arrivals.get(i) ?? 0;
        const ok = got === cell.need;
        const col = LIGHT[cell.need]!;
        const pulse = ok && !ctx.settings.reducedMotion ? 1 + 0.06 * Math.sin(time * 6) : 1;
        if (ok) {
          g.fillStyle = col;
          g.globalAlpha = 0.25;
          g.beginPath();
          g.arc(cx, cy, s * 0.42 * pulse, 0, Math.PI * 2);
          g.fill();
          g.globalAlpha = 1;
        }
        g.strokeStyle = col;
        g.lineWidth = ok ? 4 : 3;
        g.setLineDash(ok ? [] : [5, 4]);
        g.beginPath();
        g.arc(cx, cy, s * 0.32 * pulse, 0, Math.PI * 2);
        g.stroke();
        g.setLineDash([]);
        if (got && !ok) {
          // Show what is arriving now as both colour and letter, so players with CVD can reason about mixes.
          const bx = cx + s * 0.24;
          const by = cy - s * 0.24;
          const br = Math.max(7, s * 0.14);
          g.fillStyle = LIGHT[got]!;
          g.beginPath();
          g.arc(bx, by, br, 0, Math.PI * 2);
          g.fill();
          g.fillStyle = '#070e22';
          g.font = `700 ${Math.max(9, Math.round(s * 0.18))}px ui-monospace, Menlo, Consolas, monospace`;
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText(COLOR_LETTER[got] ?? '?', bx, by + 0.5);
        }
        g.fillStyle = ok ? '#070e22' : col;
        if (ok) {
          g.fillStyle = col;
          g.beginPath();
          g.arc(cx, cy, s * 0.2, 0, Math.PI * 2);
          g.fill();
          g.fillStyle = '#070e22';
        }
        g.font = `700 ${Math.round(s * 0.26)}px ui-monospace, Menlo, Consolas, monospace`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(ok ? '✓' : COLOR_LETTER[cell.need]!, cx, cy + 1);
      }
    });

    // Keyboard / pointer cursor
    if (cursorVisible && celebrate <= 0) {
      const p = center(cursor.x, cursor.y);
      g.strokeStyle = palette.amber;
      g.lineWidth = 3;
      roundRectPath(g, p.x + 3, p.y + 3, s - 6, s - 6, 6);
      g.stroke();
    }

    if (celebrate > 0) {
      const t = 1 - celebrate / CELEBRATE_S;
      g.fillStyle = `rgba(7,14,34,${Math.min(0.7, t * 1.5)})`;
      g.fillRect(0, 0, W, H);
      g.fillStyle = palette.text;
      g.font = '700 40px ui-monospace, Menlo, Consolas, monospace';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(S.solved, W / 2, H / 2 - 16);
      g.font = '600 18px system-ui, sans-serif';
      g.fillStyle = palette.cyan;
      g.fillText(S.points(puzzlePoints(moves, puzzle.par)), W / 2, H / 2 + 24);
    }
  };

  const loop = createLoop(update, render, 1 / 60);

  const reset = () => {
    loop.stop();
    total = 0;
    results = [];
    finished = false;
    celebrate = 0;
    cursorVisible = false;
    loadSlot(0);
    ctx.onScore(0);
    render();
  };
  reset();

  return {
    start: () => loop.start(),
    pause: () => loop.stop(),
    resume: () => loop.start(),
    reset,
    resize: render,
    handleInput(a: InputAction) {
      if (a.type === 'direction' && a.pressed) {
        cursorVisible = true;
        cursor = {
          x: clamp(cursor.x + DX[['right', 'down', 'left', 'up'].indexOf(a.dir)]!, 0, puzzle.size - 1),
          y: clamp(cursor.y + DY[['right', 'down', 'left', 'up'].indexOf(a.dir)]!, 0, puzzle.size - 1),
        };
      } else if (a.type === 'pointer') {
        const s = cellSize();
        const x = Math.floor((a.x - PAD) / s);
        const y = Math.floor((a.y - PAD) / s);
        if (x >= 0 && y >= 0 && x < puzzle.size && y < puzzle.size) {
          cursor = { x, y };
          cursorVisible = true;
        }
      } else if (a.type === 'primary') {
        toggleAt(cursor.x, cursor.y);
      }
    },
    dispose: () => loop.stop(),
  };
}
