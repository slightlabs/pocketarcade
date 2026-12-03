import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { clear, palette, prepareContext, roundRectPath } from '../shared/canvas';
import { createRng } from '../shared/math';
import { beep, haptic } from '../shared/sound';
import { createFuseState, playTurn, type FuseState, type TurnResult } from './logic';

const W = 480;
const H = 480;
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

/** Tile colours climb through the arcade palette; text colour keeps contrast. */
const LEVEL_STYLES: { fill: string; text: string }[] = [
  { fill: '#1e3a6e', text: '#e6edf7' }, // 1
  { fill: '#2b5a9e', text: '#e6edf7' }, // 2
  { fill: '#0f766e', text: '#e6edf7' }, // 3
  { fill: '#14b8a6', text: '#062a26' }, // 4
  { fill: '#2dd4bf', text: '#062a26' }, // 5
  { fill: '#84cc16', text: '#1a2e05' }, // 6
  { fill: '#fbbf24', text: '#3b2603' }, // 7
  { fill: '#f59e0b', text: '#3b2603' }, // 8
  { fill: '#f97316', text: '#2b1203' }, // 9
  { fill: '#f87171', text: '#2b0505' }, // 10
  { fill: '#e879f9', text: '#2e0533' }, // 11
  { fill: '#a78bfa', text: '#1e1240' }, // 12+
];

const styleFor = (level: number) => LEVEL_STYLES[Math.min(level, LEVEL_STYLES.length) - 1]!;

const cellXY = (idx: number) => ({
  x: PAD + (idx % SIZE) * (CELL + GAP),
  y: PAD + Math.floor(idx / SIZE) * (CELL + GAP),
});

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

export default function createTileFuse(ctx: GameContext): Game {
  const rng = createRng();
  setBoardSize(ctx.variant());
  let s: FuseState = createFuseState(SIZE, rng);
  let anim: { t: number; turn: TurnResult } | null = null;
  let pendingOver = false;

  const status = () => ctx.onStatus?.(`Highest tile: ${s.highest}`);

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
  };

  const loop = createLoop(update, render);

  const reset = () => {
    loop.stop();
    setBoardSize(ctx.variant());
    s = createFuseState(SIZE, rng);
    anim = null;
    pendingOver = false;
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
      if (a.type !== 'direction' || !a.pressed || pendingOver) return;
      if (anim) finishAnimation(); // a fast player skips the rest of the animation
      const turn = playTurn(s, a.dir, rng);
      if (!turn) return;
      if (turn.fused.length) {
        beep(ctx.settings.sound, 420 + s.highest * 40, 60, 'triangle');
        haptic(ctx.settings.vibration, 8);
      }
      else beep(ctx.settings.sound, 260, 25);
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
