import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { clear, palette, prepareContext, roundRectPath } from '../shared/canvas';
import { createRng } from '../shared/math';
import { beep, haptic } from '../shared/sound';
import { LEVEL_STYLES, styleFor } from '../shared/tiles';
import { canUndo, createFuseState, playTurn, undo, type FuseState, type TurnResult } from './logic';
import { pickStrings } from '../shared/i18n';
import { STRINGS } from './strings';

const W = 480;
const H = 560;
/** Height of the bar above the board (goal, moves, undo). */
const TOP = 80;
const PAD = 12;
const GAP = 10;
/** Board side length (from the player's choice: 4, 5 or 6). */
let SIZE = 5;
let CELL = 0;
const setBoardSize = (variant: string) => {
  const n = Number(variant);
  SIZE = n >= 4 && n <= 6 ? n : 5;
  CELL = (W - PAD * 2 - GAP * (SIZE - 1)) / SIZE;
};
setBoardSize('5');
/** Text and corner sizes were designed for the 5×5 cell. */
const cellScale = () => CELL / ((W - PAD * 2 - GAP * 4) / 5);
const SLIDE_S = 0.1;
const POP_S = 0.12;

const cellXY = (idx: number) => ({
  x: PAD + (idx % SIZE) * (CELL + GAP),
  y: TOP + PAD + Math.floor(idx / SIZE) * (CELL + GAP),
});

const UNDO_BTN = { x: W - PAD - 150, y: 16, w: 150, h: 48 };
const inUndo = (x: number, y: number) =>
  x >= UNDO_BTN.x && x <= UNDO_BTN.x + UNDO_BTN.w && y >= UNDO_BTN.y && y <= UNDO_BTN.y + UNDO_BTN.h;

function drawTile(g: CanvasRenderingContext2D, x: number, y: number, level: number, scale = 1): void {
  const s = styleFor(level);
  const size = CELL * scale;
  const ox = x + (CELL - size) / 2;
  const oy = y + (CELL - size) / 2;
  g.fillStyle = s.fill;
  roundRectPath(g, ox, oy, size, size, 10 * scale);
  g.fill();
  // Pixel corner notches give tiles a chunky arcade feel.
  g.fillStyle = 'rgba(255,255,255,0.18)';
  g.fillRect(ox + 8 * scale, oy + 8 * scale, 8 * scale, 8 * scale);
  if (level >= LEVEL_STYLES.length) {
    g.strokeStyle = palette.text;
    g.lineWidth = 3;
    g.strokeRect(ox + 5, oy + 5, size - 10, size - 10);
  }
  g.fillStyle = s.text;
  g.font = `700 ${Math.round((level >= 10 ? 30 : 36) * scale * cellScale())}px ui-monospace, Menlo, Consolas, monospace`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(String(level), ox + size / 2, oy + size / 2 + 2);
}

/** A small tile for the top bar. */
function drawMiniTile(g: CanvasRenderingContext2D, x: number, y: number, size: number, level: number): void {
  const st = styleFor(level);
  g.fillStyle = st.fill;
  roundRectPath(g, x, y, size, size, 8);
  g.fill();
  if (level >= LEVEL_STYLES.length) {
    g.strokeStyle = palette.text;
    g.lineWidth = 2;
    g.strokeRect(x + 4, y + 4, size - 8, size - 8);
  }
  g.fillStyle = st.text;
  g.font = `700 ${Math.round(size * 0.48)}px ui-monospace, Menlo, Consolas, monospace`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(String(level), x + size / 2, y + size / 2 + 1);
}

export default function createTileFuse(ctx: GameContext): Game {
  let S = pickStrings(STRINGS, ctx.locale());
  const rng = createRng();
  setBoardSize(ctx.variant());
  let s: FuseState = createFuseState(SIZE, rng);
  let anim: { t: number; turn: TurnResult } | null = null;
  let pendingOver = false;
  /** Shown from the move that reaches the goal until the next move. */
  let winBanner = false;
  /** Where a touch or click started, to tell a tap on Undo from a swipe. */
  let press: { x: number; y: number; swiped: boolean } | null = null;

  const status = () => ctx.onStatus?.(S.status(s.highest));

  const finishAnimation = () => {
    anim = null;
    if (pendingOver) {
      pendingOver = false;
      beep(ctx.settings.sound, 120, 260, 'sawtooth');
      loop.stop();
      render();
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
        drawTile(g, a.x + (b.x - a.x) * e, a.y + (b.y - a.y) * e, m.level);
      }
      return;
    }

    const popT = anim ? (anim.t - SLIDE_S) / POP_S : 1;
    s.board.forEach((level, i) => {
      if (!level) return;
      const { x, y } = cellXY(i);
      let scale = 1;
      if (anim && anim.turn.fused.includes(i)) scale = 1 + 0.12 * Math.sin(Math.PI * popT);
      if (anim && anim.turn.spawned === i) scale = Math.max(0.2, popT);
      drawTile(g, x, y, level, scale);
    });

    if (winBanner) {
      const by = TOP + (H - TOP) / 2 - 56;
      g.fillStyle = 'rgba(11,21,48,0.88)';
      g.fillRect(0, by, W, 112);
      g.strokeStyle = palette.amber;
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(0, by);
      g.lineTo(W, by);
      g.moveTo(0, by + 112);
      g.lineTo(W, by + 112);
      g.stroke();
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = palette.amber;
      g.font = '700 30px ui-monospace, Menlo, Consolas, monospace';
      g.fillText(S.won(s.goal), W / 2, by + 40);
      g.fillStyle = palette.text;
      g.font = '500 18px system-ui, sans-serif';
      g.fillText(S.keepGoing, W / 2, by + 78);
    }
  };

  const drawBar = (g: CanvasRenderingContext2D) => {
    g.textBaseline = 'middle';
    // Goal: a small copy of the tile to reach (ticked once reached).
    g.textAlign = 'left';
    g.fillStyle = palette.muted;
    g.font = '600 16px system-ui, sans-serif';
    g.fillText(S.goal, PAD, 40);
    const gx = PAD + g.measureText(S.goal).width + 10;
    drawMiniTile(g, gx, 18, 44, s.goal);
    if (s.won) {
      g.fillStyle = palette.amber;
      g.font = '700 22px system-ui, sans-serif';
      g.fillText('✓', gx + 52, 41);
    }

    // Moves.
    g.textAlign = 'center';
    g.fillStyle = palette.muted;
    g.font = '600 14px system-ui, sans-serif';
    g.fillText(S.moves, W / 2 + 6, 28);
    g.fillStyle = palette.text;
    g.font = '700 24px ui-monospace, Menlo, Consolas, monospace';
    g.fillText(String(s.moves), W / 2 + 6, 54);

    // Undo button, dimmed when it can't be used.
    const on = canUndo(s) && !pendingOver;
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
    g.fillText(S.undo(s.undosLeft), b.x + b.w / 2, b.y + b.h / 2 + 1);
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
    (window as unknown as { __fuseState?: () => FuseState }).__fuseState = () => s;
  }

  const reset = () => {
    loop.stop();
    setBoardSize(ctx.variant());
    S = pickStrings(STRINGS, ctx.locale());
    s = createFuseState(SIZE, rng);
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
      if (a.type !== 'direction' || !a.pressed || pendingOver) return;
      if (press) press.swiped = true;
      winBanner = false;
      if (anim) finishAnimation(); // a fast player skips the rest of the animation
      const turn = playTurn(s, a.dir, rng);
      if (!turn) return;
      if (turn.fused.length) {
        beep(ctx.settings.sound, 420 + s.highest * 40, 60, 'triangle');
        haptic(ctx.settings.vibration, 8);
      }
      else beep(ctx.settings.sound, 260, 25);
      if (turn.reachedGoal) {
        winBanner = true;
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
