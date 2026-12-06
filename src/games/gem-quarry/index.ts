import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { clear, palette, prepareContext, roundRectPath } from '../shared/canvas';
import { toDifficulty } from '../shared/difficulty';
import { createRng } from '../shared/math';
import { beep, haptic } from '../shared/sound';
import { LEVEL_STYLES, styleFor } from '../shared/tiles';
import { pickStrings } from '../shared/i18n';
import { createQuarryState, isStone, playTurn, SIZE, type QuarryState, type TurnResult } from './logic';
import { STRINGS } from './strings';

const W = 480;
const H = 480;
const PAD = 12;
const GAP = 10;
const CELL = (W - PAD * 2 - GAP * (SIZE - 1)) / SIZE;
const SLIDE_S = 0.1;
const POP_S = 0.16;

const cellXY = (idx: number) => ({
  x: PAD + (idx % SIZE) * (CELL + GAP),
  y: PAD + Math.floor(idx / SIZE) * (CELL + GAP),
});

/** A cut gem: flat crown on top, pointed below, with the level written on it. */
function drawGem(g: CanvasRenderingContext2D, x: number, y: number, level: number, scale = 1): void {
  const st = styleFor(level);
  const cx = x + CELL / 2;
  const cy = y + CELL / 2;
  const r = (CELL / 2 - 4) * scale;
  const top = cy - r * 0.78;
  const girdle = cy - r * 0.22;
  const tip = cy + r * 0.92;
  const crownL = cx - r * 0.55;
  const crownR = cx + r * 0.55;
  const left = cx - r;
  const right = cx + r;

  g.fillStyle = st.fill;
  g.beginPath();
  g.moveTo(crownL, top);
  g.lineTo(crownR, top);
  g.lineTo(right, girdle);
  g.lineTo(cx, tip);
  g.lineTo(left, girdle);
  g.closePath();
  g.fill();

  // Facets: a lighter crown and darker lower-right side.
  g.fillStyle = 'rgba(255,255,255,0.22)';
  g.beginPath();
  g.moveTo(crownL, top);
  g.lineTo(crownR, top);
  g.lineTo(right, girdle);
  g.lineTo(left, girdle);
  g.closePath();
  g.fill();
  g.fillStyle = 'rgba(0,0,0,0.16)';
  g.beginPath();
  g.moveTo(cx, girdle);
  g.lineTo(right, girdle);
  g.lineTo(cx, tip);
  g.closePath();
  g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.35)';
  g.lineWidth = 1.5;
  g.beginPath();
  g.moveTo(left, girdle);
  g.lineTo(right, girdle);
  g.moveTo(crownL, top);
  g.lineTo(cx - r * 0.25, girdle);
  g.lineTo(cx, tip);
  g.moveTo(crownR, top);
  g.lineTo(cx + r * 0.25, girdle);
  g.lineTo(cx, tip);
  g.stroke();

  if (level >= LEVEL_STYLES.length) {
    g.strokeStyle = palette.text;
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(crownL, top);
    g.lineTo(crownR, top);
    g.lineTo(right, girdle);
    g.lineTo(cx, tip);
    g.lineTo(left, girdle);
    g.closePath();
    g.stroke();
  }

  // The level, on a dark badge so it reads on every colour.
  const fs = Math.round((level >= 10 ? 22 : 26) * scale);
  const by = cy - r * 0.05;
  g.fillStyle = 'rgba(11,21,48,0.72)';
  g.beginPath();
  g.arc(cx, by, fs * 0.78, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = palette.text;
  g.font = `700 ${fs}px ui-monospace, Menlo, Consolas, monospace`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(String(level), cx, by + 1);
}

/** A boulder; cracks and pips show how many hits it has left. */
function drawStone(g: CanvasRenderingContext2D, x: number, y: number, hits: number, scale = 1, shake = 0): void {
  const cx = x + CELL / 2 + shake;
  const cy = y + CELL / 2;
  const r = (CELL / 2 - 6) * scale;
  const pts = [
    [-0.9, -0.2], [-0.55, -0.85], [0.1, -0.95], [0.75, -0.6],
    [0.95, 0.1], [0.6, 0.85], [-0.2, 0.92], [-0.85, 0.5],
  ] as const;
  g.fillStyle = '#5b6478';
  g.beginPath();
  pts.forEach(([px, py], i) => (i ? g.lineTo(cx + px * r, cy + py * r) : g.moveTo(cx + px * r, cy + py * r)));
  g.closePath();
  g.fill();
  g.fillStyle = '#7b8498';
  g.beginPath();
  g.moveTo(cx - 0.55 * r, cy - 0.85 * r);
  g.lineTo(cx + 0.1 * r, cy - 0.95 * r);
  g.lineTo(cx + 0.75 * r, cy - 0.6 * r);
  g.lineTo(cx + 0.2 * r, cy - 0.3 * r);
  g.lineTo(cx - 0.6 * r, cy - 0.25 * r);
  g.closePath();
  g.fill();

  if (hits === 1) {
    // Cracked: one more hit breaks it.
    g.strokeStyle = '#1b2236';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(cx - 0.1 * r, cy - 0.9 * r);
    g.lineTo(cx + 0.1 * r, cy - 0.35 * r);
    g.lineTo(cx - 0.2 * r, cy + 0.05 * r);
    g.lineTo(cx + 0.15 * r, cy + 0.5 * r);
    g.lineTo(cx - 0.05 * r, cy + 0.9 * r);
    g.moveTo(cx - 0.2 * r, cy + 0.05 * r);
    g.lineTo(cx - 0.65 * r, cy + 0.2 * r);
    g.stroke();
  }

  // Pips: one per hit left.
  g.fillStyle = palette.text;
  const n = Math.max(0, hits);
  for (let i = 0; i < n; i++) {
    g.beginPath();
    g.arc(cx + (i - (n - 1) / 2) * 14 * scale, cy + r * 0.55, 4 * scale, 0, Math.PI * 2);
    g.fill();
  }
}

/** Shards flying out of a broken stone, p from 0 to 1. */
function drawShards(g: CanvasRenderingContext2D, idx: number, p: number): void {
  const { x, y } = cellXY(idx);
  const cx = x + CELL / 2;
  const cy = y + CELL / 2;
  g.globalAlpha = 1 - p;
  g.fillStyle = '#7b8498';
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.4;
    const d = 8 + p * CELL * 0.55;
    const s = 9 * (1 - p * 0.6);
    g.fillRect(cx + Math.cos(a) * d - s / 2, cy + Math.sin(a) * d - s / 2 + p * p * 14, s, s);
  }
  g.globalAlpha = 1;
}

export default function createGemQuarry(ctx: GameContext): Game {
  let S = pickStrings(STRINGS, ctx.locale());
  const rng = createRng();
  let s: QuarryState = createQuarryState(toDifficulty(ctx.variant()), rng);
  let anim: { t: number; turn: TurnResult } | null = null;
  let pendingOver = false;

  const status = () => ctx.onStatus?.(S.status(s.highest, s.untilStone));

  const finishAnimation = () => {
    anim = null;
    if (pendingOver) {
      pendingOver = false;
      beep(ctx.settings.sound, 120, 260, 'sawtooth');
      loop.stop();
      render();
      ctx.onShareText?.(S.share(s.highest, s.stonesBroken));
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

    const sliding = anim && anim.t < SLIDE_S;
    const popT = anim && !sliding ? (anim.t - SLIDE_S) / POP_S : 1;

    // Stones never slide; during the slide show them as they were before the hits.
    s.board.forEach((v, i) => {
      const before = anim && (anim.turn.cracked.includes(i) || anim.turn.broken.includes(i));
      if (sliding && before) {
        const { x, y } = cellXY(i);
        drawStone(g, x, y, anim!.turn.broken.includes(i) ? 1 : -v + 1);
        return;
      }
      if (!isStone(v)) return;
      const { x, y } = cellXY(i);
      if (anim && anim.turn.stone === i) {
        if (sliding) return;
        drawStone(g, x, y, -v, Math.max(0.2, popT));
        return;
      }
      const shake = anim && !sliding && anim.turn.cracked.includes(i) && !ctx.settings.reducedMotion ? Math.sin(popT * Math.PI * 6) * 3 * (1 - popT) : 0;
      drawStone(g, x, y, -v, 1, shake);
    });

    if (sliding) {
      const p = anim!.t / SLIDE_S;
      const e = 1 - (1 - p) * (1 - p);
      for (const m of anim!.turn.moves) {
        const a = cellXY(m.from);
        const b = cellXY(m.to);
        drawGem(g, a.x + (b.x - a.x) * e, a.y + (b.y - a.y) * e, m.level);
      }
      return;
    }

    s.board.forEach((v, i) => {
      if (v <= 0) return;
      if (anim && anim.turn.spawned === i && popT < 0.35) return; // appears after the fuse pop
      const { x, y } = cellXY(i);
      let scale = 1;
      if (anim && anim.turn.fused.includes(i)) scale = 1 + 0.14 * Math.sin(Math.PI * popT);
      if (anim && anim.turn.spawned === i) scale = Math.max(0.2, (popT - 0.35) / 0.65);
      drawGem(g, x, y, v, scale);
    });

    if (anim) for (const b of anim.turn.broken) drawShards(g, b, popT);
  };

  const loop = createLoop(update, render);

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    s = createQuarryState(toDifficulty(ctx.variant()), rng);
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
      if (turn.broken.length) {
        beep(ctx.settings.sound, 180, 120, 'square');
        haptic(ctx.settings.vibration, 20);
      } else if (turn.cracked.length) {
        beep(ctx.settings.sound, 220, 70, 'square');
        haptic(ctx.settings.vibration, 10);
      } else if (turn.fused.length) {
        beep(ctx.settings.sound, 420 + s.highest * 40, 60, 'triangle');
        haptic(ctx.settings.vibration, 8);
      } else beep(ctx.settings.sound, 260, 25);
      if (turn.stone >= 0) beep(ctx.settings.sound, 110, 90, 'triangle');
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
