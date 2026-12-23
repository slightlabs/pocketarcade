import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { palette, prepareContext, roundRectPath } from '../shared/canvas';
import { createRng } from '../shared/math';
import { beep, haptic } from '../shared/sound';
import { toDifficulty } from '../shared/difficulty';
import { createTapper } from '../shared/ui';
import { pickStrings } from '../shared/i18n';
import { STRINGS } from './strings';
import {
  COLS,
  LOCK_DELAY,
  ROWS,
  cellsOf,
  createState,
  ghostY,
  gravityInterval,
  hardDrop,
  holdPiece,
  lockActive,
  move,
  onGround,
  resolveClear,
  rotate,
  softStep,
  stepDown,
  type LockResult,
  type TetrisState,
} from './logic';

export const W = 480;
export const H = 640;

const CELL = 24;
const BX = 20;
const BY = 64;
const BOARD_W = COLS * CELL;
const BOARD_H = ROWS * CELL;

// Right-hand panel.
const PX = 276;
const PW = 188;
const NEXT_BOX = { x: PX, y: 64, w: PW, h: 118 };
const HOLD_BOX = { x: PX, y: 198, w: PW, h: 84 };
const STATS_Y = 320;

/** Piece colours, indexed by piece type (I O T S Z J L). */
const COLORS = ['#22d3ee', '#fbbf24', '#a78bfa', '#4ade80', '#f87171', '#60a5fa', '#fb923c'];

const SOFT_INTERVAL = 0.045;
const CLEAR_TIME = 0.32;
const DAS = 0.18; // delay before a held direction starts repeating
const ARR = 0.055; // seconds between auto-shifts

function drawBlock(g: CanvasRenderingContext2D, x: number, y: number, size: number, color: string, alpha = 1): void {
  const pad = Math.max(1.5, size * 0.06);
  g.globalAlpha = alpha;
  g.fillStyle = color;
  roundRectPath(g, x + pad, y + pad, size - pad * 2, size - pad * 2, size * 0.16);
  g.fill();
  g.fillStyle = 'rgba(255,255,255,0.25)';
  roundRectPath(g, x + pad * 2, y + pad * 2, size - pad * 4, (size - pad * 4) * 0.35, size * 0.1);
  g.fill();
  g.fillStyle = 'rgba(0,0,0,0.18)';
  g.fillRect(x + pad * 2, y + size - pad * 2 - size * 0.1, size - pad * 4, size * 0.09);
  g.globalAlpha = 1;
}

/** Draw a piece's cells; px,py is the board-space top-left of cell (0,0). */
function drawCells(
  g: CanvasRenderingContext2D,
  type: number,
  rot: number,
  px: number,
  py: number,
  size: number,
  alpha = 1,
): void {
  const color = COLORS[type]!;
  for (const [cx, cy] of cellsOf({ type, rot, x: 0, y: 0 })) {
    drawBlock(g, px + cx * size, py + cy * size, size, color, alpha);
  }
}

/** Preview of a piece type centred in a box. */
function drawPreview(g: CanvasRenderingContext2D, type: number, cx: number, cy: number, cell: number): void {
  const cells = cellsOf({ type, rot: 0, x: 0, y: 0 });
  const w = Math.max(...cells.map(([x]) => x)) + 1;
  const h = Math.max(...cells.map(([, y]) => y)) + 1;
  const ox = cx - (w * cell) / 2;
  const oy = cy - (h * cell) / 2;
  for (const [x, y] of cells) drawBlock(g, ox + x * cell, oy + y * cell, cell, COLORS[type]!, 0.95);
}

export default function createBlockDrop(ctx: GameContext): Game {
  const S = pickStrings(STRINGS, ctx.locale());
  const rng = createRng();
  let s: TetrisState = createState(rng, toDifficulty(ctx.variant()));
  let dropAcc = 0;
  let groundT = 0;
  let clearT = 0;
  let overT = -1;
  let popup: { text: string; sub: string; t: number } | null = null;
  // Held left/right auto-repeat (the host sends one action per key press).
  const held = { dir: 0 as -1 | 0 | 1, t: 0 };
  let lastActive: TetrisState['active'] = s.active;
  const tapper = createTapper();

  const status = () => ctx.onStatus?.(S.status(s.level, s.lines));

  const say = (text: string, sub = '') => {
    popup = { text, sub, t: 0 };
  };

  /** Shared aftermath of any action that locks the piece. */
  const onLock = (res: LockResult, hardDist = 0) => {
    const sound = ctx.settings.sound;
    if (res.rows.length > 0) {
      const n = res.rows.length;
      const base = 440 + n * 90;
      for (let i = 0; i <= n; i++) beep(sound, base + i * 110, 90, 'triangle');
      haptic(ctx.settings.vibration, n >= 4 ? [20, 40, 20, 40, 20] : 18);
      say(S.clearNames[n - 1] ?? S.clear, `+${res.points + hardDist * 2}`);
      clearT = 0;
    } else {
      beep(sound, 170, 55, 'triangle');
      haptic(ctx.settings.vibration, 8);
      if (hardDist > 0) say(`+${hardDist * 2}`);
    }
    ctx.onScore(s.score);
    status();
    if (s.over) {
      overT = 0;
      beep(sound, 140, 500, 'sawtooth');
    }
  };

  const update = (dt: number) => {
    if (s.active !== lastActive) {
      lastActive = s.active;
      held.dir = 0; // a new piece starts with no direction held
      groundT = 0;
    }

    // Horizontal auto-repeat for a held direction.
    if (held.dir !== 0 && s.active && !s.clearing && !s.over) {
      held.t += dt;
      while (held.t >= DAS) {
        held.t -= ARR;
        if (!move(s, held.dir)) break; // pressed against a wall: stop trying
      }
    }

    if (popup) {
      popup.t += dt;
      if (popup.t > 1.2) popup = null;
    }

    if (s.clearing) {
      clearT += dt;
      if (clearT >= CLEAR_TIME) {
        resolveClear(s);
        clearT = 0;
        ctx.onScore(s.score);
        status();
        if (s.over) overT = 0;
      }
    } else if (s.active && !s.over) {
      if (onGround(s)) {
        groundT += dt;
        if (groundT >= LOCK_DELAY) {
          onLock(lockActive(s));
          groundT = 0;
        }
      } else {
        groundT = 0;
        dropAcc = Math.min(dropAcc, gravityInterval(s.level, s.difficulty));
        const interval = s.soft ? SOFT_INTERVAL : gravityInterval(s.level, s.difficulty);
        dropAcc += dt;
        while (dropAcc >= interval && s.active && !s.clearing) {
          dropAcc -= interval;
          if (onGround(s)) break;
          const r = s.soft ? softStep(s) : stepDown(s);
          if (r !== 'moved') {
            dropAcc = 0;
            break;
          }
        }
      }
    }

    // However it ended: Hold can bring back a piece with no room, without locking one.
    if (s.over && overT < 0) overT = 0;
    if (overT >= 0) {
      overT += dt;
      if (overT > (ctx.settings.reducedMotion ? 0.5 : 1.1)) {
        overT = -1;
        loop.stop();
        render();
        ctx.onGameOver(s.score);
      }
    }
  };

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    const bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#0b1530');
    bg.addColorStop(1, '#101d42');
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);

    // ---- Board ---------------------------------------------------------
    g.fillStyle = '#081129';
    roundRectPath(g, BX - 6, BY - 6, BOARD_W + 12, BOARD_H + 12, 12);
    g.fill();
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const even = (r + c) % 2 === 0;
        g.fillStyle = even ? '#0e1a3a' : '#101d40';
        roundRectPath(g, BX + c * CELL + 1, BY + r * CELL + 1, CELL - 2, CELL - 2, 4);
        g.fill();
      }
    }

    // Settled blocks.
    for (let i = 0; i < s.board.length; i++) {
      const v = s.board[i]!;
      if (!v) continue;
      const r = Math.floor(i / COLS);
      if (s.clearing?.includes(r)) continue; // drawn flashing below
      drawBlock(g, BX + (i % COLS) * CELL, BY + r * CELL, CELL, COLORS[v - 1]!);
    }

    // Flashing rows.
    if (s.clearing) {
      const k = (clearT / CLEAR_TIME) % 1;
      const alpha = 0.45 + 0.45 * Math.sin(k * Math.PI * 2);
      for (const r of s.clearing) {
        g.fillStyle = `rgba(255,255,255,${alpha})`;
        g.fillRect(BX, BY + r * CELL, BOARD_W, CELL);
        for (let c = 0; c < COLS; c++) {
          const v = s.board[r * COLS + c]!;
          if (v) drawBlock(g, BX + c * CELL, BY + r * CELL, CELL, COLORS[v - 1]!, alpha);
        }
      }
    }

    // Ghost + active piece.
    if (s.active && !s.over) {
      const gy = ghostY(s);
      const a = s.active;
      if (gy !== a.y) {
        for (const [cx, cy] of cellsOf(a)) {
          if (gy + cy < 0 || gy + cy >= ROWS) continue;
          const px = BX + (a.x + cx) * CELL;
          const py = BY + (gy + cy) * CELL;
          g.strokeStyle = 'rgba(230,237,247,0.3)';
          g.lineWidth = 1.5;
          roundRectPath(g, px + 3, py + 3, CELL - 6, CELL - 6, 5);
          g.stroke();
        }
      }
      drawCells(g, a.type, a.rot, BX + a.x * CELL, BY + a.y * CELL, CELL);
    }

    if (s.over) {
      g.fillStyle = 'rgba(4,10,26,0.55)';
      g.fillRect(BX - 6, BY - 6, BOARD_W + 12, BOARD_H + 12);
    }

    // ---- Side panel ----------------------------------------------------
    g.fillStyle = palette.muted;
    g.font = '700 13px system-ui, sans-serif';
    g.textAlign = 'left';
    g.fillText(S.next, NEXT_BOX.x, NEXT_BOX.y - 8);
    g.fillText(S.hold, HOLD_BOX.x, HOLD_BOX.y - 8);

    for (const box of [NEXT_BOX, HOLD_BOX]) {
      g.fillStyle = 'rgba(22,38,77,0.65)';
      roundRectPath(g, box.x, box.y, box.w, box.h, 12);
      g.fill();
      g.strokeStyle = 'rgba(138,155,189,0.25)';
      g.lineWidth = 1.5;
      g.stroke();
    }

    // Next: show the first two upcoming pieces.
    s.queue.slice(0, 2).forEach((type, i) => {
      drawPreview(g, type, NEXT_BOX.x + NEXT_BOX.w / 2, NEXT_BOX.y + 34 + i * 52, i === 0 ? 22 : 15);
    });

    // Hold.
    if (s.hold !== null) drawPreview(g, s.hold, HOLD_BOX.x + HOLD_BOX.w / 2, HOLD_BOX.y + HOLD_BOX.h / 2, 20);
    else {
      g.fillStyle = 'rgba(138,155,189,0.5)';
      g.font = '600 15px system-ui, sans-serif';
      g.textAlign = 'center';
      g.fillText('—', HOLD_BOX.x + HOLD_BOX.w / 2, HOLD_BOX.y + HOLD_BOX.h / 2);
    }
    if (s.active && !s.canHold) {
      g.fillStyle = 'rgba(138,155,189,0.55)';
      g.font = '600 11px system-ui, sans-serif';
      g.textAlign = 'center';
      g.fillText(S.used, HOLD_BOX.x + HOLD_BOX.w / 2, HOLD_BOX.y + HOLD_BOX.h - 8);
    }

    // Stats.
    const stat = (label: string, value: string, y: number, color = palette.text) => {
      g.fillStyle = palette.muted;
      g.font = '600 12px system-ui, sans-serif';
      g.textAlign = 'left';
      g.fillText(label, PX, y);
      g.fillStyle = color;
      g.font = '800 24px ui-monospace, Menlo, monospace';
      g.textAlign = 'right';
      g.fillText(value, PX + PW, y + 2);
    };
    stat(S.score, String(s.score), STATS_Y);
    stat(S.level, String(s.level), STATS_Y + 44);
    stat(S.lines, String(s.lines), STATS_Y + 88);

    // Controls hint at the bottom of the panel.
    g.fillStyle = 'rgba(138,155,189,0.6)';
    g.font = '600 11px system-ui, sans-serif';
    g.textAlign = 'center';
    g.fillText(S.hint, PX + PW / 2, STATS_Y + 150, PW);

    // Popup.
    if (popup) {
      const k = popup.t / 1.2;
      g.globalAlpha = Math.max(0, 1 - k * k);
      g.fillStyle = palette.amber;
      g.font = '800 30px ui-monospace, Menlo, monospace';
      g.textAlign = 'center';
      g.fillText(popup.text, W / 2, BY + 150 - k * 26);
      if (popup.sub) {
        g.fillStyle = '#ffffff';
        g.font = '700 17px ui-monospace, Menlo, monospace';
        g.fillText(popup.sub, W / 2, BY + 178 - k * 26);
      }
      g.globalAlpha = 1;
    }
  };

  const loop = createLoop(update, render);

  const reset = () => {
    loop.stop();
    s = createState(rng, toDifficulty(ctx.variant()));
    dropAcc = 0;
    groundT = 0;
    clearT = 0;
    overT = -1;
    held.dir = 0;
    lastActive = s.active;
    popup = null;
    tapper.cancel();
    ctx.onScore(0);
    status();
    render();
  };
  reset();

  const doHardDrop = () => {
    if (!s.active || s.over || s.clearing) return;
    const { dist, result } = hardDrop(s);
    onLock(result, dist);
  };

  const doHold = () => {
    if (!holdPiece(s)) return;
    beep(ctx.settings.sound, 420, 35, 'square');
    haptic(ctx.settings.vibration, 8);
    ctx.onScore(s.score);
    status();
  };

  const inRect = (x: number, y: number, r: { x: number; y: number; w: number; h: number }) =>
    x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;

  return {
    start: () => loop.start(),
    pause() {
      held.dir = 0;
      s.soft = false;
      tapper.cancel();
      loop.stop();
    },
    resume: () => loop.start(),
    reset,
    resize: render,
    handleInput(action: InputAction) {
      if (action.type === 'direction') {
        const d = action.dir === 'left' ? -1 : action.dir === 'right' ? 1 : 0;
        if (d !== 0) {
          if (action.pressed) {
            if (move(s, d)) {
              held.dir = d as -1 | 1;
              held.t = -DAS * 0.6; // first repeat comes a little sooner
              groundT = 0;
            }
          } else if (held.dir === d) held.dir = 0;
        } else if (action.dir === 'up') {
          if (action.pressed && rotate(s, 1)) {
            beep(ctx.settings.sound, 520, 30, 'square');
            groundT = 0;
          }
        } else if (action.dir === 'down') {
          // Keyboard/d-pad release turns soft drop off; a tap latches it
          // until the piece locks (lockActive clears s.soft).
          s.soft = action.pressed;
          if (action.pressed && s.active && !s.clearing && !onGround(s)) softStep(s);
        }
      } else if (action.type === 'key') {
        if (action.key === 'q') doHold();
        else if (rotate(s, -1)) beep(ctx.settings.sound, 430, 30, 'square');
      } else if (action.type === 'primary') {
        doHardDrop();
      } else if (action.type === 'pointer') {
        const tap = tapper.handle(action);
        if (!tap) return;
        if (inRect(tap.x, tap.y, HOLD_BOX)) doHold();
        else if (inRect(tap.x, tap.y, { x: BX - 8, y: BY - 8, w: BOARD_W + 16, h: BOARD_H + 16 })) doHardDrop();
      }
    },
    dispose: () => loop.stop(),
  };
}
