import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { clear, palette, prepareContext, roundRectPath } from '../shared/canvas';
import { createRng } from '../shared/math';
import { beep, haptic } from '../shared/sound';
import { styleFor } from '../shared/tiles';
import { PROGRESS_WORDS, recentAverage } from '../shared/progress';
import { pickStrings } from '../shared/i18n';
import {
  createMergeState,
  playMove,
  undo,
  WIN_TILE,
  type MergeState,
  type TurnResult,
} from './logic';
import { STRINGS } from './strings';

const W = 480;
const H = 560;
/** Height of the bar above the board (score, goal, undo). */
const TOP = 84;
const PAD = 12;
const GAP = 10;
/** Board side length (from the player's choice: 4, 5 or 6). */
let SIZE = 4;
let CELL = 0;
const setBoardSize = (variant: string) => {
  const n = Number(variant);
  SIZE = n >= 4 && n <= 6 ? n : 4;
  CELL = (W - PAD * 2 - GAP * (SIZE - 1)) / SIZE;
};
setBoardSize('4');
const SLIDE_S = 0.1;
const POP_S = 0.12;
const MONO = 'ui-monospace, Menlo, Consolas, monospace';

const cellXY = (idx: number) => ({
  x: PAD + (idx % SIZE) * (CELL + GAP),
  y: TOP + PAD + Math.floor(idx / SIZE) * (CELL + GAP),
});

const UNDO_BTN = { x: W - PAD - 150, y: 16, w: 150, h: 48 };
const inUndo = (x: number, y: number) =>
  x >= UNDO_BTN.x && x <= UNDO_BTN.x + UNDO_BTN.w && y >= UNDO_BTN.y && y <= UNDO_BTN.y + UNDO_BTN.h;

/** Tile colour level: 2 is 1, 4 is 2, … (2048 is 11, bigger tiles share the top style). */
const levelOf = (value: number) => Math.round(Math.log2(value));

function drawTile(g: CanvasRenderingContext2D, x: number, y: number, value: number, scale = 1): void {
  const s = styleFor(levelOf(value));
  const size = CELL * scale;
  const ox = x + (CELL - size) / 2;
  const oy = y + (CELL - size) / 2;
  g.fillStyle = s.fill;
  roundRectPath(g, ox, oy, size, size, Math.max(4, CELL * 0.11 * scale));
  g.fill();
  const digits = String(value).length;
  g.fillStyle = s.text;
  g.font = `700 ${Math.round(CELL * scale * (digits <= 2 ? 0.4 : digits === 3 ? 0.32 : digits === 4 ? 0.25 : 0.2))}px ${MONO}`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(String(value), ox + size / 2, oy + size / 2 + 2);
}

/** A small tile for the goal in the top bar. */
function drawMiniTile(g: CanvasRenderingContext2D, x: number, y: number, size: number, value: number): void {
  const st = styleFor(levelOf(value));
  g.fillStyle = st.fill;
  roundRectPath(g, x, y, size, size, 8);
  g.fill();
  g.fillStyle = st.text;
  g.font = `700 ${Math.round(size * 0.34)}px ${MONO}`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(String(value), x + size / 2, y + size / 2 + 1);
}

export default function create2048(ctx: GameContext): Game {
  let S = pickStrings(STRINGS, ctx.locale());
  const rng = createRng();
  setBoardSize(ctx.variant());
  let s: MergeState = createMergeState(SIZE, rng);
  let anim: { t: number; turn: TurnResult } | null = null;
  let pendingOver = false;
  /** Shown from the move that reaches 2048 until the next move. */
  let winBanner = false;
  /** Where a touch or click started, to tell a tap on Undo from a swipe. */
  let press: { x: number; y: number; swiped: boolean } | null = null;

  const status = () => ctx.onStatus?.(S.status(s.score, s.maxTile));

  const finishAnimation = () => {
    anim = null;
    if (pendingOver) {
      pendingOver = false;
      beep(ctx.settings.sound, 120, 260, 'sawtooth');
      loop.stop();
      render();
      ctx.onShareText?.(S.share(s.score, s.maxTile));
      if (ctx.onProgress) {
        const earlier = ctx.history?.() ?? [];
        const PW = pickStrings(PROGRESS_WORDS, ctx.locale());
        ctx.onProgress(
          { score: s.score, moves: s.moves },
          [PW.compare(S.scoreWord, s.score, recentAverage(earlier.map((r) => r.stats.score ?? 0))), s.won ? S.reached2048 : S.fellShort],
        );
      }
      ctx.onGameOver(s.score);
    }
  };

  const update = (dt: number) => {
    if (!anim) return;
    anim.t += dt;
    if (anim.t >= SLIDE_S + POP_S) finishAnimation();
  };

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    clear(g, W, H);
    drawBar(g);

    const boardX = PAD;
    const boardY = TOP + PAD;
    const boardSide = SIZE * CELL + (SIZE - 1) * GAP;
    g.fillStyle = palette.grid;
    roundRectPath(g, boardX - 6, boardY - 6, boardSide + 12, boardSide + 12, 14);
    g.fill();

    for (let i = 0; i < SIZE * SIZE; i++) {
      const { x, y } = cellXY(i);
      g.fillStyle = palette.panel;
      roundRectPath(g, x, y, CELL, CELL, 10);
      g.fill();
    }

    if (anim && anim.t < SLIDE_S) {
      // Slide phase: draw tiles travelling from old to new cells.
      const p = anim.t / SLIDE_S;
      const e = 1 - (1 - p) * (1 - p);
      for (const m of anim.turn.moves) {
        const a = cellXY(m.from);
        const b = cellXY(m.to);
        drawTile(g, a.x + (b.x - a.x) * e, a.y + (b.y - a.y) * e, m.value);
      }
      return;
    }

    const popT = anim ? (anim.t - SLIDE_S) / POP_S : 1;
    s.board.forEach((value, i) => {
      if (!value) return;
      const { x, y } = cellXY(i);
      let scale = 1;
      if (anim && anim.turn.merged.includes(i)) scale = 1 + 0.12 * Math.sin(Math.PI * popT);
      if (anim && anim.turn.spawned === i) scale = Math.max(0.2, popT);
      drawTile(g, x, y, value, scale);
    });

    if (winBanner) {
      const by = boardY + boardSide / 2 - 56;
      g.fillStyle = 'rgba(11,21,48,0.88)';
      g.fillRect(boardX, by, boardSide, 112);
      g.strokeStyle = palette.amber;
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(boardX, by);
      g.lineTo(boardX + boardSide, by);
      g.moveTo(boardX, by + 112);
      g.lineTo(boardX + boardSide, by + 112);
      g.stroke();
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = palette.amber;
      g.font = `700 ${Math.round(Math.min(34, CELL * 0.4))}px ${MONO}`;
      g.fillText(S.won(WIN_TILE), boardX + boardSide / 2, by + 40);
      g.fillStyle = palette.text;
      g.font = '500 18px system-ui, sans-serif';
      g.fillText(S.keepGoing, boardX + boardSide / 2, by + 78);
    }
  };

  const drawBar = (g: CanvasRenderingContext2D) => {
    g.textBaseline = 'middle';
    // Score.
    g.textAlign = 'left';
    g.fillStyle = palette.muted;
    g.font = '600 13px system-ui, sans-serif';
    g.fillText(S.score, PAD, 26);
    g.fillStyle = palette.text;
    g.font = `700 28px ${MONO}`;
    g.fillText(String(s.score), PAD, 56);

    // Goal: a small copy of the 2048 tile (ticked once reached).
    g.textAlign = 'center';
    g.fillStyle = palette.muted;
    g.font = '600 13px system-ui, sans-serif';
    g.fillText(S.goal, W / 2, 26);
    const gx = W / 2 - 30;
    drawMiniTile(g, gx, 42, 40, WIN_TILE);
    if (s.won) {
      g.fillStyle = palette.amber;
      g.font = '700 22px system-ui, sans-serif';
      g.fillText('✓', gx + 48, 64);
    }

    // Undo button, dimmed when it can't be used.
    const on = s.history.length > 0 && !s.over && !pendingOver;
    const b = UNDO_BTN;
    g.globalAlpha = on ? 1 : 0.45;
    g.fillStyle = palette.panel;
    roundRectPath(g, b.x, b.y, b.w, b.h, 10);
    g.fill();
    g.strokeStyle = on ? palette.cyan : palette.muted;
    g.lineWidth = 2;
    roundRectPath(g, b.x + 1, b.y + 1, b.w - 2, b.h - 2, 9);
    g.stroke();
    g.fillStyle = palette.text;
    g.font = '700 18px system-ui, sans-serif';
    g.fillText(S.undo, b.x + b.w / 2, b.y + b.h / 2 + 1);
    g.globalAlpha = 1;
  };

  const doUndo = () => {
    if (pendingOver) return;
    if (anim) finishAnimation();
    if (!undo(s)) return;
    winBanner = false;
    beep(ctx.settings.sound, 330, 40, 'triangle');
    ctx.onScore(s.score);
    status();
    render();
  };

  const loop = createLoop(update, render);

  if (import.meta.env.DEV) {
    // Dev-only hook for scripts and tests; stripped from production builds.
    (window as unknown as { __merge2048?: () => MergeState }).__merge2048 = () => s;
  }

  const reset = () => {
    loop.stop();
    setBoardSize(ctx.variant());
    S = pickStrings(STRINGS, ctx.locale());
    s = createMergeState(SIZE, rng);
    anim = null;
    pendingOver = false;
    winBanner = false;
    press = null;
    ctx.onScore(0);
    status();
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
      if (a.type === 'digit' && a.value === 0) return doUndo(); // 0, Backspace or Delete
      if (a.type === 'pointer') {
        if (a.phase === 'down') press = { x: a.x, y: a.y, swiped: false };
        else if (a.phase === 'up') {
          if (press && !press.swiped && inUndo(press.x, press.y) && inUndo(a.x, a.y)) doUndo();
          press = null;
        }
        return;
      }
      if (a.type !== 'direction' || !a.pressed || pendingOver || s.over) return;
      if (press) press.swiped = true;
      if (anim) finishAnimation(); // a fast player skips the rest of the animation
      const turn = playMove(s, a.dir, rng);
      if (!turn) {
        beep(ctx.settings.sound, 160, 40, 'square');
        return;
      }
      winBanner = winBanner || turn.reachedWin;
      const level = Math.round(Math.log2(Math.max(s.maxTile, 2)));
      beep(ctx.settings.sound, turn.gained ? 380 + level * 30 : 260, turn.gained ? 70 : 25);
      if (turn.gained) haptic(ctx.settings.vibration, 8);
      if (turn.reachedWin) {
        beep(ctx.settings.sound, 880, 160, 'triangle');
        haptic(ctx.settings.vibration, [20, 40, 20]);
      }
      ctx.onScore(s.score);
      status();
      pendingOver = s.over;
      if (ctx.settings.reducedMotion) finishAnimation();
      else anim = { t: 0, turn };
      render();
    },
    dispose: () => loop.stop(),
  };
}
