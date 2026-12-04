import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { palette, prepareContext, roundRectPath } from '../shared/canvas';
import { createRng } from '../shared/math';
import { beep, haptic } from '../shared/sound';
import { toDifficulty } from '../shared/difficulty';
import { CPU, createBloomState, count, EMPTY, finalScore, plant, preview, ROCK, SIZE, undo, YOU, type BloomState, type Cell } from './logic';

export const W = 360;
export const H = 600;
const CELL = 46;
const GX = (W - CELL * SIZE) / 2;
const GY = 66;
const BOARD_BOTTOM = GY + CELL * SIZE;
const BTN = { y: H - 66, h: 50, w: 150 };
const UNDO_X = W / 2 - BTN.w - 6;
const PLANT_X = W / 2 + 6;

const COL = { you: '#2dd4bf', youDark: '#0f766e', cpu: '#fb7185', cpuDark: '#9f1239', soil: '#2a211c', soilHi: '#33281f' };
/** Animation timings (seconds): your seed shows, then the computer's, then the garden grows. */
const T = { cpuSeed: 0.3, grow: 0.65, done: 1.1 };

export default function createBloom(ctx: GameContext): Game {
  const rng = createRng();
  const fresh = () => createBloomState(rng, toDifficulty(ctx.variant()));
  let s: BloomState = fresh();
  let sel: number | null = null;
  let keyboard = false;
  let anim: { before: Cell[]; seeds: number[]; t: number } | null = null;
  let time = 0;
  let endT = -1;

  const scoreNow = () => count(s.board, YOU) * 10;
  const status = () => ctx.onStatus?.(`Round ${s.round} · You ${count(s.board, YOU)} – ${count(s.board, CPU)} CPU`);

  const update = (dt: number) => {
    time += dt;
    if (anim) {
      const prev = anim.t;
      anim.t += dt;
      if (prev < T.cpuSeed && anim.t >= T.cpuSeed && anim.seeds[1] !== undefined) beep(ctx.settings.sound, 330, 60, 'triangle');
      if (prev < T.grow && anim.t >= T.grow && s.changed.size) {
        beep(ctx.settings.sound, 520 + Math.min(8, s.changed.size) * 40, 120, 'triangle');
        haptic(ctx.settings.vibration, 12);
      }
      if (anim.t >= T.done) {
        anim = null;
        if (s.done) endT = 0;
      }
    }
    if (endT >= 0) {
      if (endT === 0) {
        const you = count(s.board, YOU);
        const cpu = count(s.board, CPU);
        const won = you > cpu;
        beep(ctx.settings.sound, won ? 1046 : 196, 400, 'triangle');
        haptic(ctx.settings.vibration, won ? [30, 40, 30, 40, 60] : 80);
        const level = { easy: 'Easy', normal: 'Normal', hard: 'Hard' }[s.difficulty];
        ctx.onShareText?.(`PocketArcade Bloom · ${won ? 'won' : you === cpu ? 'drew' : 'lost'} ${you}–${cpu} on ${level} · ${finalScore(s)} points`);
      }
      endT += dt;
      if (endT > 1.8) {
        endT = -1;
        loop.stop();
        render();
        ctx.onScore(finalScore(s));
        ctx.onGameOver(finalScore(s));
      }
    }
  };

  // ---------- drawing ----------

  const flower = (g: CanvasRenderingContext2D, x: number, y: number, who: Cell, scale = 1, alpha = 1) => {
    if (scale <= 0) return;
    g.globalAlpha = alpha;
    const light = who === YOU ? COL.you : COL.cpu;
    const dark = who === YOU ? COL.youDark : COL.cpuDark;
    const r = 15 * scale;
    const turn = who === YOU ? 0 : Math.PI / 5;
    g.fillStyle = light;
    for (let k = 0; k < 5; k++) {
      const a = turn + (k * Math.PI * 2) / 5 - Math.PI / 2;
      g.beginPath();
      g.ellipse(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, r * 0.42, r * 0.3, a, 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = dark;
    g.beginPath();
    g.arc(x, y, r * 0.32, 0, Math.PI * 2);
    g.fill();
    // A small shape inside so the two sides differ by more than colour.
    g.fillStyle = '#f8fafc';
    if (who === YOU) {
      g.beginPath();
      g.arc(x, y, r * 0.12, 0, Math.PI * 2);
      g.fill();
    } else g.fillRect(x - r * 0.1, y - r * 0.1, r * 0.2, r * 0.2);
    g.globalAlpha = 1;
  };

  const seed = (g: CanvasRenderingContext2D, x: number, y: number, who: Cell, alpha = 1) => {
    g.globalAlpha = alpha;
    g.fillStyle = who === YOU ? COL.you : COL.cpu;
    g.beginPath();
    g.ellipse(x, y, 5, 7, 0.4, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = who === YOU ? COL.you : COL.cpu;
    g.lineWidth = 2;
    g.beginPath();
    g.arc(x, y, 12, 0, Math.PI * 2);
    g.stroke();
    g.globalAlpha = 1;
  };

  const btn = (g: CanvasRenderingContext2D, x: number, label: string, fill: string, on: boolean) => {
    g.globalAlpha = on ? 1 : 0.4;
    g.fillStyle = fill;
    roundRectPath(g, x, BTN.y, BTN.w, BTN.h, 12);
    g.fill();
    g.fillStyle = palette.text;
    g.font = '800 16px system-ui, sans-serif';
    g.textAlign = 'center';
    g.fillText(label, x + BTN.w / 2, BTN.y + 31);
    g.globalAlpha = 1;
  };

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    g.fillStyle = palette.bg;
    g.fillRect(0, 0, W, H);

    // What to show: during the animation, the board before growth with the new seeds.
    const growing = anim && anim.t >= T.grow;
    const shown: Cell[] = anim && !growing ? anim.before : s.board;
    const youN = count(s.board, YOU);
    const cpuN = count(s.board, CPU);

    // Header.
    g.textBaseline = 'alphabetic';
    g.font = '800 20px system-ui, sans-serif';
    g.textAlign = 'left';
    g.fillStyle = COL.you;
    g.fillText(`You ${anim && !growing ? count(anim.before, YOU) : youN}`, GX, 40);
    g.textAlign = 'right';
    g.fillStyle = COL.cpu;
    g.fillText(`${anim && !growing ? count(anim.before, CPU) : cpuN} CPU`, W - GX, 40);
    g.textAlign = 'center';
    g.fillStyle = palette.muted;
    g.font = '600 13px system-ui, sans-serif';
    g.fillText(s.done && !anim ? 'Garden full' : `Round ${s.round}`, W / 2, 38);

    // Preview of growth for the selected cell.
    const pv = sel !== null && !anim && !s.done && s.board[sel] === EMPTY ? preview(s.board, sel) : null;

    g.fillStyle = '#132a1f';
    roundRectPath(g, GX - 6, GY - 6, CELL * SIZE + 12, CELL * SIZE + 12, 14);
    g.fill();
    for (let i = 0; i < SIZE * SIZE; i++) {
      const c = i % SIZE;
      const r = Math.floor(i / SIZE);
      const x = GX + c * CELL;
      const y = GY + r * CELL;
      const cx = x + CELL / 2;
      const cy = y + CELL / 2;
      const v = shown[i]!;
      g.fillStyle = (r + c) % 2 ? COL.soil : COL.soilHi;
      roundRectPath(g, x + 2, y + 2, CELL - 4, CELL - 4, 8);
      g.fill();
      if (v === ROCK) {
        g.fillStyle = '#475569';
        roundRectPath(g, x + 7, y + 9, CELL - 14, CELL - 16, 10);
        g.fill();
        g.fillStyle = '#64748b';
        roundRectPath(g, x + 12, y + 11, CELL - 26, 7, 4);
        g.fill();
        continue;
      }
      if (anim) {
        const seedIdx = anim.seeds.indexOf(i);
        if (!growing && seedIdx >= 0) {
          if (seedIdx === 0 || anim.t >= T.cpuSeed) seed(g, cx, cy, seedIdx === 0 ? YOU : CPU);
          continue;
        }
        if (growing && s.changed.has(i)) {
          const k = Math.min(1, (anim.t - T.grow) / (T.done - T.grow));
          const from = s.changed.get(i)!;
          if (from === YOU || from === CPU) {
            // Turning: shrink the old flower, grow the new one.
            if (k < 0.5) flower(g, cx, cy, from, 1 - k * 2);
            else flower(g, cx, cy, v, (k - 0.5) * 2);
          } else flower(g, cx, cy, v, ctx.settings.reducedMotion ? 1 : Math.min(1, k * 1.4));
          continue;
        }
      }
      if (v === YOU || v === CPU) {
        const sway = ctx.settings.reducedMotion ? 0 : Math.sin(time * 2 + i) * 0.03;
        flower(g, cx, cy, v, 1 + sway);
      }
      if (pv && v === EMPTY && pv[i] === YOU && i !== sel) {
        g.strokeStyle = COL.you;
        g.lineWidth = 2;
        g.setLineDash([4, 4]);
        roundRectPath(g, x + 6, y + 6, CELL - 12, CELL - 12, 8);
        g.stroke();
        g.setLineDash([]);
      }
      if (pv && v === CPU && pv[i] === YOU) {
        g.strokeStyle = COL.you;
        g.lineWidth = 3;
        roundRectPath(g, x + 3, y + 3, CELL - 6, CELL - 6, 8);
        g.stroke();
      }
    }
    if (sel !== null && !anim && !s.done) {
      const x = GX + (sel % SIZE) * CELL;
      const y = GY + Math.floor(sel / SIZE) * CELL;
      if (s.board[sel] === EMPTY) seed(g, x + CELL / 2, y + CELL / 2, YOU, 0.7);
      g.strokeStyle = keyboard ? palette.violet : palette.amber;
      g.lineWidth = 3;
      roundRectPath(g, x + 1, y + 1, CELL - 2, CELL - 2, 9);
      g.stroke();
    }

    // Help text.
    g.textAlign = 'center';
    g.fillStyle = palette.text;
    g.font = '700 15px system-ui, sans-serif';
    let line = 'Tap soil to see what it would grow';
    if (anim) line = anim.t < T.grow ? 'The computer plants…' : s.changed.size ? `The garden grows: ${s.changed.size} changed` : 'The garden grows';
    else if (s.done) line = youN > cpuN ? `You win ${youN}–${cpuN}!` : youN === cpuN ? `A draw, ${youN}–${cpuN}` : `The computer wins ${cpuN}–${youN}`;
    else if (pv) {
      const gain = count(pv, YOU) - youN - 1;
      line = `Tap again to plant${gain > 0 ? `: +${gain} more if left alone` : ''}`;
    }
    g.fillText(line, W / 2, BOARD_BOTTOM + 34);
    g.fillStyle = palette.muted;
    g.font = '500 12.5px system-ui, sans-serif';
    g.fillText('Soil blooms with 3+ neighbours of one colour.', W / 2, BOARD_BOTTOM + 64);
    g.fillText('A flower turns when 4+ rivals outnumber its friends by 2.', W / 2, BOARD_BOTTOM + 84);
    g.fillText('Dashed soil would bloom for you if left alone.', W / 2, BOARD_BOTTOM + 104);

    btn(g, UNDO_X, '↶ Undo', palette.panel, !!s.history.length && !anim && !s.done);
    btn(g, PLANT_X, '✿ Plant', '#0f766e', sel !== null && !anim && !s.done && s.board[sel] === EMPTY);
  };

  const loop = createLoop(update, render);

  const reset = () => {
    loop.stop();
    s = fresh();
    sel = null;
    anim = null;
    endT = -1;
    ctx.onScore(0);
    status();
    render();
  };
  reset();

  if (import.meta.env.DEV) {
    // Dev-only hook for scripts and tests; stripped from production builds.
    (window as unknown as { __bloomState?: () => BloomState }).__bloomState = () => s;
  }

  const doPlant = () => {
    if (sel === null || anim || s.done || s.board[sel] !== EMPTY) return;
    const before = s.board.slice() as Cell[];
    const target = sel;
    if (!plant(s, target, rng)) return;
    const seeds = s.planted;
    before[target] = YOU;
    anim = { before, seeds, t: 0 };
    // The computer's seed is drawn from `seeds`, not baked into `before`.
    sel = null;
    beep(ctx.settings.sound, 600, 50, 'square');
    haptic(ctx.settings.vibration, 10);
    ctx.onScore(scoreNow());
    status();
    if (!loop.running) render();
  };

  const doUndo = () => {
    if (anim || !undo(s)) return;
    beep(ctx.settings.sound, 300, 60, 'triangle');
    ctx.onScore(scoreNow());
    status();
    if (!loop.running) render();
  };

  return {
    start: () => loop.start(),
    pause: () => loop.stop(),
    resume: () => loop.start(),
    reset,
    resize: render,
    handleInput(action: InputAction) {
      if (endT >= 0) return;
      if (action.type === 'pointer') {
        if (action.phase !== 'down') return;
        const { x, y } = action;
        keyboard = false;
        if (y >= BTN.y && y <= BTN.y + BTN.h) {
          if (x >= UNDO_X && x <= UNDO_X + BTN.w) doUndo();
          else if (x >= PLANT_X && x <= PLANT_X + BTN.w) doPlant();
          return;
        }
        const c = Math.floor((x - GX) / CELL);
        const r = Math.floor((y - GY) / CELL);
        if (c < 0 || c >= SIZE || r < 0 || r >= SIZE) {
          sel = null;
          return;
        }
        const i = r * SIZE + c;
        if (s.board[i] !== EMPTY) {
          sel = null;
          return;
        }
        if (sel === i) doPlant();
        else sel = i;
        return;
      }
      if (action.type === 'direction' && action.pressed) {
        keyboard = true;
        const cur = sel ?? Math.floor((SIZE * SIZE) / 2);
        const d = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[action.dir];
        const c = (cur % SIZE + d[0]! + SIZE) % SIZE;
        const r = (Math.floor(cur / SIZE) + d[1]! + SIZE) % SIZE;
        sel = r * SIZE + c;
        return;
      }
      if (action.type === 'primary') return doPlant();
      if (action.type === 'digit' && action.value === 0) doUndo();
    },
    dispose: () => loop.stop(),
  };
}
