import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { palette, prepareContext, roundRectPath } from '../shared/canvas';
import { createRng } from '../shared/math';
import { beep, haptic } from '../shared/sound';
import { toDifficulty } from '../shared/difficulty';
import {
  COLS,
  createChainState,
  ghost,
  hardDrop,
  move,
  POP_DURATION,
  rotate,
  ROWS,
  satellite,
  stepChain,
  type ChainState,
} from './logic';
import { pickStrings } from '../shared/i18n';
import { STRINGS } from './strings';

export const W = 300;
export const H = 600;
const CELL = 44;
const BX = (W - CELL * COLS) / 2;
const BY = 64;
const R = CELL * 0.42;

/** Colour and symbol per orb, so colours can be told apart without colour. */
const ORBS = [
  { fill: '#f87171', glow: 'rgba(248,113,113,0.35)', ink: '#450a0a' },
  { fill: '#4ade80', glow: 'rgba(74,222,128,0.35)', ink: '#052e16' },
  { fill: '#60a5fa', glow: 'rgba(96,165,250,0.35)', ink: '#082f49' },
  { fill: '#fbbf24', glow: 'rgba(251,191,36,0.35)', ink: '#451a03' },
  { fill: '#c084fc', glow: 'rgba(192,132,252,0.35)', ink: '#3b0764' },
];

function drawSymbol(g: CanvasRenderingContext2D, kind: number, x: number, y: number, r: number): void {
  g.beginPath();
  switch (kind) {
    case 1: // circle
      g.arc(x, y, r, 0, Math.PI * 2);
      break;
    case 2: // diamond
      g.moveTo(x, y - r * 1.2);
      g.lineTo(x + r * 1.2, y);
      g.lineTo(x, y + r * 1.2);
      g.lineTo(x - r * 1.2, y);
      break;
    case 3: // triangle
      g.moveTo(x, y - r * 1.2);
      g.lineTo(x + r * 1.15, y + r * 0.8);
      g.lineTo(x - r * 1.15, y + r * 0.8);
      break;
    case 4: // square
      g.rect(x - r * 0.9, y - r * 0.9, r * 1.8, r * 1.8);
      break;
    default: {
      // star
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const rr = i % 2 ? r * 0.55 : r * 1.25;
        g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rr, y + Math.sin(a) * rr);
      }
    }
  }
  g.closePath();
  g.fill();
}

function drawOrb(g: CanvasRenderingContext2D, color: number, x: number, y: number, scale = 1, alpha = 1): void {
  const o = ORBS[color - 1]!;
  const r = R * scale;
  g.globalAlpha = alpha;
  g.fillStyle = o.glow;
  g.beginPath();
  g.arc(x, y, r * 1.3, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = o.fill;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = 'rgba(255,255,255,0.35)';
  g.beginPath();
  g.arc(x - r * 0.35, y - r * 0.4, r * 0.28, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = o.ink;
  drawSymbol(g, color, x, y + 1, r * 0.32);
  g.globalAlpha = 1;
}

const cellX = (c: number) => BX + c * CELL + CELL / 2;
const cellY = (r: number) => BY + r * CELL + CELL / 2;

export default function createGlowChain(ctx: GameContext): Game {
  const S = pickStrings(STRINGS, ctx.locale());
  const rng = createRng();
  let s: ChainState = createChainState(rng, toDifficulty(ctx.variant()));
  let popup: { text: string; t: number } | null = null;
  // Held-key auto-repeat for sideways moves.
  const held = { dir: 0, t: 0 };
  // Touch drag state.
  let drag: { x: number; y: number; col: number; t: number; moved: boolean } | null = null;
  let time = 0;

  const status = () => ctx.onStatus?.(S.status(s.level, Math.max(1, s.bestChain)));

  const sideways = (d: number) => {
    if (move(s, d)) beep(ctx.settings.sound, 300, 20, 'square');
  };

  const update = (dt: number) => {
    time += dt;
    if (held.dir !== 0) {
      held.t += dt;
      // Repeat after a short delay, then quickly.
      while (held.t >= 0.17) {
        held.t -= 0.055;
        sideways(held.dir);
      }
    }
    if (popup) {
      popup.t += dt;
      if (popup.t > 1) popup = null;
    }
    const events = stepChain(s, dt);
    const sound = ctx.settings.sound;
    for (const e of events) {
      if (e === 'land') beep(sound, 180, 40, 'triangle');
      else if (e === 'pop') {
        beep(sound, 660, 90, 'sine');
        haptic(ctx.settings.vibration, 12);
      } else if (e === 'chain') {
        beep(sound, 660 + s.chain * 110, 120, 'triangle');
        haptic(ctx.settings.vibration, [15, 30, 15]);
        popup = { text: S.chain(s.chain), t: 0 };
      } else if (e === 'level') {
        beep(sound, 988, 160, 'triangle');
      } else if (e === 'over') {
        beep(sound, 110, 400, 'sawtooth');
        ctx.onScore(s.score);
        status();
        loop.stop();
        render();
        ctx.onGameOver(s.score);
        return;
      }
      status();
    }
    ctx.onScore(s.score);
  };

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    const bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#0b1530');
    bg.addColorStop(1, '#101c3f');
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);

    // Next pair.
    g.fillStyle = palette.muted;
    g.font = '600 13px system-ui, sans-serif';
    g.textAlign = 'left';
    g.fillText(S.next, BX, 36);
    drawOrb(g, s.next[1], BX + 62, 22, 0.55);
    drawOrb(g, s.next[0], BX + 62, 42, 0.55);
    g.textAlign = 'right';
    g.fillStyle = palette.muted;
    g.fillText(S.level(s.level), BX + CELL * COLS, 36);

    // Well.
    g.fillStyle = '#081129';
    roundRectPath(g, BX - 6, BY - 6, CELL * COLS + 12, CELL * ROWS + 12, 12);
    g.fill();
    g.fillStyle = 'rgba(148,163,184,0.06)';
    for (let r = 0; r < ROWS; r++)
      for (let c = 0; c < COLS; c++) if ((r + c) % 2 === 0) g.fillRect(BX + c * CELL, BY + r * CELL, CELL, CELL);
    // Entry marker: the game ends if this cell fills.
    g.strokeStyle = 'rgba(248,113,113,0.5)';
    g.lineWidth = 2;
    g.setLineDash([4, 4]);
    g.strokeRect(BX + 2 * CELL + 3, BY + 3, CELL - 6, CELL - 6);
    g.setLineDash([]);

    // Settled orbs (falling ones animate from their old row).
    const falling = new Map(s.falls.map((f) => [f.to * COLS + f.col, f]));
    const fallProgress = (f: { from: number; to: number }) => {
      const d = f.to - f.from;
      const t = Math.min(1, s.phaseT / (0.06 + d * 0.035));
      return f.from + d * (1 - (1 - t) * (1 - t));
    };
    const popSet = new Set(s.popping);
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const i = r * COLS + c;
        const v = s.board[i];
        if (!v) continue;
        const f = falling.get(i);
        const row = f && s.phase === 'settle' ? fallProgress(f) : r;
        if (popSet.has(i) && s.phase === 'pop') {
          const k = s.phaseT / POP_DURATION;
          const flash = ctx.settings.reducedMotion ? 1 : 1 + Math.sin(k * Math.PI * 4) * 0.12;
          drawOrb(g, v, cellX(c), cellY(row), flash * (1 + k * 0.3), 1 - k * 0.8);
        } else {
          drawOrb(g, v, cellX(c), cellY(row));
        }
      }
    }

    // Landing ghost and the active pair.
    if (s.pair && s.phase === 'drop') {
      for (const o of ghost(s)) {
        if (o.row < 0) continue;
        g.strokeStyle = ORBS[o.color - 1]!.fill;
        g.globalAlpha = 0.5;
        g.lineWidth = 2;
        g.beginPath();
        g.arc(cellX(o.col), cellY(o.row), R * 0.8, 0, Math.PI * 2);
        g.stroke();
        g.globalAlpha = 1;
      }
      const p = s.pair;
      const [sc, sr] = satellite(p);
      drawOrb(g, p.b, cellX(sc), cellY(sr));
      drawOrb(g, p.a, cellX(p.col), cellY(p.row));
      // Pivot ring shows which orb the pair turns around.
      g.strokeStyle = 'rgba(255,255,255,0.6)';
      g.lineWidth = 2;
      g.beginPath();
      g.arc(cellX(p.col), cellY(p.row), R + 3, 0, Math.PI * 2);
      g.stroke();
    }

    if (popup) {
      g.globalAlpha = Math.max(0, 1 - popup.t);
      g.fillStyle = palette.amber;
      g.font = '800 30px ui-monospace, Menlo, monospace';
      g.textAlign = 'center';
      g.fillText(popup.text, W / 2, BY + 150 - popup.t * 30);
      g.globalAlpha = 1;
    }
    void time;
  };

  const loop = createLoop(update, render);

  const reset = () => {
    loop.stop();
    s = createChainState(rng, toDifficulty(ctx.variant()));
    popup = null;
    held.dir = 0;
    drag = null;
    ctx.onScore(0);
    status();
    render();
  };
  reset();

  if (import.meta.env.DEV) {
    // Dev-only hook for scripts and tests; stripped from production builds.
    (window as unknown as { __chainState?: () => ChainState }).__chainState = () => s;
  }

  const doRotate = (dir: 1 | -1) => {
    if (rotate(s, dir)) beep(ctx.settings.sound, 520, 25, 'square');
  };
  const doDrop = () => {
    const events: never[] = [];
    if (hardDrop(s, events) >= 0 && s.phase === 'settle') beep(ctx.settings.sound, 160, 60, 'triangle');
  };

  return {
    start: () => loop.start(),
    pause() {
      held.dir = 0;
      s.soft = false;
      drag = null;
      loop.stop();
    },
    resume: () => loop.start(),
    reset,
    resize: render,
    handleInput(action: InputAction) {
      if (action.type === 'direction') {
        if (action.dir === 'left' || action.dir === 'right') {
          const d = action.dir === 'left' ? -1 : 1;
          if (action.pressed) {
            sideways(d);
            held.dir = d;
            held.t = 0;
          } else if (held.dir === d) held.dir = 0;
        } else if (action.dir === 'up') {
          if (action.pressed) doRotate(1);
        } else if (action.dir === 'down') {
          s.soft = action.pressed;
        }
      } else if (action.type === 'primary') {
        doDrop();
      } else if (action.type === 'pointer') {
        if (action.phase === 'down') {
          drag = { x: action.x, y: action.y, col: s.pair?.col ?? 0, t: time, moved: false };
          return;
        }
        if (!drag) return;
        const dx = action.x - drag.x;
        const dy = action.y - drag.y;
        if (action.phase === 'move') {
          // Slide the pair one column per ~cell of drag.
          const want = drag.col + Math.round(dx / (CELL * 0.85));
          if (s.pair) {
            let guard = 0;
            while (s.pair && s.pair.col !== want && guard++ < COLS) {
              if (!move(s, Math.sign(want - s.pair.col))) break;
            }
          }
          if (Math.abs(dx) > 10) drag.moved = true;
          // A slow downward drag soft-drops.
          s.soft = dy > 34 && dy > Math.abs(dx) * 1.4;
          if (s.soft) drag.moved = true;
          return;
        }
        // Released.
        const quick = time - drag.t < 0.28;
        if (quick && dy > 60 && dy > Math.abs(dx) * 1.4) doDrop();
        else if (!drag.moved) doRotate(action.x > W / 2 ? 1 : -1);
        s.soft = false;
        drag = null;
      }
    },
    dispose: () => loop.stop(),
  };
}
