import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { palette, prepareContext, roundRectPath } from '../shared/canvas';
import { createRng } from '../shared/math';
import { beep, haptic } from '../shared/sound';
import { toDifficulty } from '../shared/difficulty';
import { canPlace, cellsOf, createFitState, extent, place, SIZE, wouldClear, type FitState, type Piece } from './logic';
import { pickStrings } from '../shared/i18n';
import { STRINGS } from './strings';

export const W = 360;
export const H = 600;
const CELL = 40;
const BX = (W - CELL * SIZE) / 2;
const BY = 72;
const TRAY_Y = 500;
const TRAY_CELL = 22;
const SLOT_X = [W / 6, W / 2, (W * 5) / 6];
/** How far above the finger a dragged piece floats, so the finger doesn't hide it. */
const LIFT = 70;

const COLORS = ['#f87171', '#fb923c', '#fbbf24', '#4ade80', '#2dd4bf', '#60a5fa', '#c084fc'];

function drawBlock(g: CanvasRenderingContext2D, x: number, y: number, size: number, color: string, alpha = 1): void {
  const pad = Math.max(1.5, size * 0.05);
  g.globalAlpha = alpha;
  g.fillStyle = color;
  roundRectPath(g, x + pad, y + pad, size - pad * 2, size - pad * 2, size * 0.18);
  g.fill();
  g.fillStyle = 'rgba(255,255,255,0.28)';
  roundRectPath(g, x + pad * 2, y + pad * 2, size - pad * 4, (size - pad * 4) * 0.38, size * 0.12);
  g.fill();
  g.fillStyle = 'rgba(0,0,0,0.16)';
  g.fillRect(x + pad * 2, y + size - pad * 2 - size * 0.12, size - pad * 4, size * 0.1);
  g.globalAlpha = 1;
}

interface Drag {
  slot: number;
  x: number;
  y: number;
  /** Snapped board cell, or null if the piece isn't over a valid spot. */
  cell: { col: number; row: number } | null;
}

export default function createBlockFit(ctx: GameContext): Game {
  const S = pickStrings(STRINGS, ctx.locale());
  const rng = createRng();
  let s: FitState = createFitState(rng, toDifficulty(ctx.variant()));
  let drag: Drag | null = null;
  // Keyboard play: a cursor on the board and a selected tray slot.
  let cursor = { col: 3, row: 3 };
  let selected = 0;
  let keyboard = false;
  let clearing: { cells: { i: number; color: number }[]; t: number } | null = null;
  let popups: { text: string; x: number; y: number; t: number; big: boolean }[] = [];
  let overT = -1;

  const status = () => ctx.onStatus?.(S.status(s.lines, s.combo));

  const firstSlot = () => {
    const i = s.tray.findIndex((p) => p);
    return i < 0 ? 0 : i;
  };

  /** Top-left board cell for a piece whose centre is at x,y. */
  const snap = (p: Piece, x: number, y: number) => {
    const { w, h } = extent(p);
    const col = Math.round((x - (w * CELL) / 2 - BX) / CELL);
    const row = Math.round((y - (h * CELL) / 2 - BY) / CELL);
    return canPlace(s.board, p, col, row) ? { col, row } : null;
  };

  const tryPlace = (slot: number, col: number, row: number): boolean => {
    const p = s.tray[slot];
    if (!p) return false;
    const before = s.board.slice();
    const res = place(s, slot, col, row);
    if (!res) return false;
    const sound = ctx.settings.sound;
    ctx.onScore(s.score);
    const cx = BX + (col + extent(p).w / 2) * CELL;
    const cy = BY + (row + extent(p).h / 2) * CELL;
    if (res.cleared.length) {
      clearing = {
        cells: res.cleared.map((i) => ({ i, color: before[i] || p.color })),
        t: 0,
      };
      const lines = res.rows.length + res.cols.length;
      beep(sound, 520 + lines * 120, 140, 'triangle');
      haptic(ctx.settings.vibration, lines > 1 ? [15, 30, 15] : 15);
      popups.push({ text: `+${res.points}`, x: cx, y: cy, t: 0, big: false });
      if (res.combo > 1) popups.push({ text: S.combo(res.combo), x: W / 2, y: BY + 140, t: 0, big: true });
      else if (lines >= 2) popups.push({ text: lines >= 3 ? S.amazing : S.great, x: W / 2, y: BY + 140, t: 0, big: true });
    } else {
      beep(sound, 240, 40, 'square');
    }
    if (s.board.every((v) => v === 0)) popups.push({ text: S.clear, x: W / 2, y: BY + 190, t: 0, big: true });
    selected = firstSlot();
    status();
    if (s.over) overT = 0;
    return true;
  };

  const update = (dt: number) => {
    if (clearing) {
      clearing.t += dt;
      if (clearing.t > 0.4) clearing = null;
    }
    popups = popups.filter((p) => (p.t += dt) < 1.1);
    if (overT >= 0) {
      overT += dt;
      if (overT > 0.9) {
        overT = -1;
        beep(ctx.settings.sound, 120, 400, 'sawtooth');
        loop.stop();
        render();
        ctx.onGameOver(s.score);
      }
    }
  };

  const drawPiece = (g: CanvasRenderingContext2D, p: Piece, x: number, y: number, size: number, alpha = 1) => {
    const { w, h } = extent(p);
    const left = x - (w * size) / 2;
    const top = y - (h * size) / 2;
    for (const [cx, cy] of cellsOf(p)) drawBlock(g, left + cx * size, top + cy * size, size, COLORS[p.color - 1]!, alpha);
  };

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    const bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#0b1530');
    bg.addColorStop(1, '#13204a');
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);

    g.fillStyle = palette.muted;
    g.font = '600 14px system-ui, sans-serif';
    g.textAlign = 'left';
    g.fillText(S.lines(s.lines), BX, 44);
    if (s.combo > 1) {
      g.textAlign = 'right';
      g.fillStyle = palette.amber;
      g.fillText(`Combo ×${s.combo}`, BX + CELL * SIZE, 44);
    }

    // Board.
    g.fillStyle = '#081129';
    roundRectPath(g, BX - 6, BY - 6, CELL * SIZE + 12, CELL * SIZE + 12, 12);
    g.fill();
    for (let r = 0; r < SIZE; r++)
      for (let c = 0; c < SIZE; c++) {
        g.fillStyle = (r + c) % 2 ? '#101d40' : '#0e1a3a';
        roundRectPath(g, BX + c * CELL + 1.5, BY + r * CELL + 1.5, CELL - 3, CELL - 3, 6);
        g.fill();
      }

    // Placement preview: where the piece will go, and the lines it will clear.
    const active = drag ?? (keyboard && s.tray[selected] ? { slot: selected, cell: cursor } : null);
    let preview: { p: Piece; col: number; row: number; ok: boolean } | null = null;
    if (active && active.cell && s.tray[active.slot]) {
      const p = s.tray[active.slot]!;
      preview = { p, ...active.cell, ok: canPlace(s.board, p, active.cell.col, active.cell.row) };
    }
    const lit = new Set<number>();
    if (preview?.ok) {
      const { rows, cols } = wouldClear(s.board, preview.p, preview.col, preview.row);
      for (const r of rows) for (let c = 0; c < SIZE; c++) lit.add(r * SIZE + c);
      for (const c of cols) for (let r = 0; r < SIZE; r++) lit.add(r * SIZE + c);
    }
    for (let i = 0; i < s.board.length; i++) {
      const v = s.board[i];
      if (!v) continue;
      const c = i % SIZE;
      const r = Math.floor(i / SIZE);
      // Blocks about to clear take the dragged piece's colour, as a hint.
      const color = lit.has(i) && preview ? COLORS[preview.p.color - 1]! : COLORS[v - 1]!;
      drawBlock(g, BX + c * CELL, BY + r * CELL, CELL, color);
    }
    if (preview) {
      for (const [x, y] of cellsOf(preview.p)) {
        const c = preview.col + x;
        const r = preview.row + y;
        if (c < 0 || c >= SIZE || r < 0 || r >= SIZE) continue;
        if (preview.ok) drawBlock(g, BX + c * CELL, BY + r * CELL, CELL, COLORS[preview.p.color - 1]!, 0.4);
        else {
          g.strokeStyle = 'rgba(248,113,113,0.7)';
          g.lineWidth = 2;
          roundRectPath(g, BX + c * CELL + 4, BY + r * CELL + 4, CELL - 8, CELL - 8, 6);
          g.stroke();
        }
      }
    }
    if (clearing) {
      const k = clearing.t / 0.4;
      for (const { i, color } of clearing.cells) {
        const c = i % SIZE;
        const r = Math.floor(i / SIZE);
        const size = CELL * (1 - k * (ctx.settings.reducedMotion ? 0 : 0.6));
        const off = (CELL - size) / 2;
        drawBlock(g, BX + c * CELL + off, BY + r * CELL + off, size, COLORS[color - 1]!, 1 - k);
      }
    }
    if (keyboard && !drag) {
      g.strokeStyle = palette.cyan;
      g.lineWidth = 2;
      roundRectPath(g, BX + cursor.col * CELL + 1, BY + cursor.row * CELL + 1, CELL - 2, CELL - 2, 7);
      g.stroke();
    }

    // Tray.
    g.fillStyle = 'rgba(22,38,77,0.6)';
    roundRectPath(g, 10, TRAY_Y - 70, W - 20, 140, 16);
    g.fill();
    s.tray.forEach((p, i) => {
      if (!p || drag?.slot === i) return;
      drawPiece(g, p, SLOT_X[i]!, TRAY_Y, TRAY_CELL, hasRoom(p) ? 1 : 0.3);
      if (keyboard && i === selected) {
        g.strokeStyle = palette.cyan;
        g.lineWidth = 2;
        roundRectPath(g, SLOT_X[i]! - 56, TRAY_Y - 62, 112, 124, 12);
        g.stroke();
      }
    });
    if (drag && s.tray[drag.slot]) drawPiece(g, s.tray[drag.slot]!, drag.x, drag.y - LIFT, CELL * 0.92);

    for (const p of popups) {
      g.globalAlpha = Math.max(0, 1 - p.t / 1.1);
      g.fillStyle = p.big ? palette.amber : '#ffffff';
      g.font = p.big ? '800 30px ui-monospace, Menlo, monospace' : '700 20px ui-monospace, Menlo, monospace';
      g.textAlign = 'center';
      g.fillText(p.text, p.x, p.y - p.t * 30);
      g.globalAlpha = 1;
    }
  };

  const hasRoom = (p: Piece) => {
    for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) if (canPlace(s.board, p, c, r)) return true;
    return false;
  };

  const loop = createLoop(update, render);

  const reset = () => {
    loop.stop();
    s = createFitState(rng, toDifficulty(ctx.variant()));
    drag = null;
    clearing = null;
    popups = [];
    overT = -1;
    selected = 0;
    cursor = { col: 3, row: 3 };
    ctx.onScore(0);
    status();
    render();
  };
  reset();

  if (import.meta.env.DEV) {
    // Dev-only hook for scripts and tests; stripped from production builds.
    (window as unknown as { __fitState?: () => FitState }).__fitState = () => s;
  }

  const slotAt = (x: number, y: number) => {
    if (y < TRAY_Y - 75 || y > TRAY_Y + 75) return -1;
    const i = Math.min(2, Math.max(0, Math.floor(x / (W / 3))));
    return s.tray[i] ? i : -1;
  };

  return {
    start: () => loop.start(),
    pause() {
      drag = null;
      loop.stop();
    },
    resume: () => loop.start(),
    reset,
    resize: render,
    handleInput(action: InputAction) {
      if (overT >= 0) return;
      if (action.type === 'pointer') {
        keyboard = false;
        if (action.phase === 'down') {
          const slot = slotAt(action.x, action.y);
          if (slot >= 0) {
            drag = { slot, x: action.x, y: action.y, cell: null };
            drag.cell = snap(s.tray[slot]!, action.x, action.y - LIFT);
            beep(ctx.settings.sound, 420, 20, 'square');
          }
          return;
        }
        if (!drag) return;
        drag.x = action.x;
        drag.y = action.y;
        drag.cell = snap(s.tray[drag.slot]!, action.x, action.y - LIFT);
        if (action.phase === 'up') {
          if (!drag.cell || !tryPlace(drag.slot, drag.cell.col, drag.cell.row)) beep(ctx.settings.sound, 160, 50, 'triangle');
          drag = null;
        }
        return;
      }
      if (action.type === 'direction') {
        if (!action.pressed) return;
        keyboard = true;
        if (!s.tray[selected]) selected = firstSlot();
        const p = s.tray[selected];
        const { w, h } = p ? extent(p) : { w: 1, h: 1 };
        const d = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[action.dir];
        cursor = {
          col: Math.max(0, Math.min(SIZE - w, cursor.col + d[0]!)),
          row: Math.max(0, Math.min(SIZE - h, cursor.row + d[1]!)),
        };
        return;
      }
      if (action.type === 'primary') {
        if (!keyboard) {
          keyboard = true;
          selected = firstSlot();
          return;
        }
        if (!tryPlace(selected, cursor.col, cursor.row)) {
          // Doesn't fit here: switch to the next piece in the tray.
          for (let k = 1; k <= 3; k++) {
            const n = (selected + k) % 3;
            if (s.tray[n]) {
              selected = n;
              break;
            }
          }
          beep(ctx.settings.sound, 330, 25, 'square');
        }
      }
    },
    dispose: () => loop.stop(),
  };
}
