import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { palette, prepareContext } from '../shared/canvas';
import { beep, haptic } from '../shared/sound';
import { pickStrings } from '../shared/i18n';
import { createRng } from '../shared/math';
import { drawButton, hit, type Btn } from '../shared/ui';
import type { Difficulty } from '../shared/difficulty';
import { DOWN, LEFT, RIGHT, UP, generate, points, rotate, solved, turnsBetween, wet, type Board } from './logic';
import { STRINGS } from './strings';

export const W = 360;
export const H = 540;
const GY = 66;
const SPAN = 328;
const HINT_BTN: Btn = { x: W / 2 - 70, y: H - 64, w: 140, h: 46 };

export default function createWaterworks(ctx: GameContext): Game {
  let S = pickStrings(STRINGS, ctx.locale());
  const rng = createRng();
  let level: Difficulty = 'normal';
  let b: Board = generate(level, rng);
  let tiles: number[] = [];
  /** Visual rotation lag per tile, in quarter turns (eases to 0). */
  let spin: number[] = [];
  let locked: boolean[] = [];
  let water = new Set<number>();
  let cursor = 0;
  let showCursor = false;
  let turns = 0;
  let hints = 0;
  let done = false;
  let doneT = 0;
  let score = 0;

  const status = () => ctx.onStatus?.(S.status(level));
  const cs = () => SPAN / b.n;
  const gx = () => (W - SPAN) / 2;

  const finish = () => {
    water = wet(b.n, tiles, b.source);
    if (!done && solved(b.n, tiles, b.source)) {
      done = true;
      doneT = 0;
      score = points(level, turns, b.par, hints);
      ctx.onScore(score);
      beep(ctx.settings.sound, 988, 300, 'triangle', 0.045);
      haptic(ctx.settings.vibration, [20, 40, 20, 40, 40]);
    }
  };

  const turn = (i: number) => {
    if (done || locked[i]) return;
    tiles[i] = rotate(tiles[i]!);
    if (!ctx.settings.reducedMotion) spin[i] = (spin[i] ?? 0) - 1;
    turns++;
    const before = water.size;
    finish();
    beep(ctx.settings.sound, water.size > before ? 560 : 340, 25, 'triangle', 0.03);
  };

  const hint = () => {
    if (done) return;
    const wrong = tiles.flatMap((m, i) => (!locked[i] && turnsBetween(m, b.solution[i]!) > 0 ? [i] : []));
    // Prefer a wrong tile next to the water, so the hint extends the flow.
    const near = wrong.filter((i) => [i - b.n, i + b.n, i % b.n ? i - 1 : -1, (i + 1) % b.n ? i + 1 : -1].some((j) => water.has(j)));
    const pool = near.length ? near : wrong;
    if (!pool.length) {
      // Already matching the answer everywhere it can: lock everything left.
      return;
    }
    const i = pool[Math.floor(rng() * pool.length)]!;
    const k = turnsBetween(tiles[i]!, b.solution[i]!);
    tiles[i] = b.solution[i]!;
    if (!ctx.settings.reducedMotion) spin[i] = (spin[i] ?? 0) - k;
    locked[i] = true;
    cursor = i;
    hints++;
    beep(ctx.settings.sound, 660, 60, 'triangle', 0.03);
    finish();
  };

  const update = (dt: number) => {
    const k = Math.min(1, dt * 16);
    for (let i = 0; i < spin.length; i++) if (spin[i]) spin[i] = Math.abs(spin[i]!) < 0.01 ? 0 : spin[i]! * (1 - k);
    if (done) {
      doneT += dt;
      if (doneT > 1.6) {
        loop.stop();
        render();
        ctx.onShareText?.(S.share(level, turns, b.par, hints));
        ctx.onGameOver(score);
      }
    }
  };

  const drawTile = (g: CanvasRenderingContext2D, i: number) => {
    const n = b.n;
    const s = cs();
    const cx = gx() + (i % n) * s + s / 2;
    const cy = GY + Math.floor(i / n) * s + s / 2;
    const m = tiles[i]!;
    const isWet = water.has(i);
    g.fillStyle = locked[i] ? '#172554' : '#131c33';
    g.beginPath();
    g.roundRect(cx - s / 2 + 1.5, cy - s / 2 + 1.5, s - 3, s - 3, s * 0.14);
    g.fill();

    g.save();
    g.translate(cx, cy);
    g.rotate((spin[i] ?? 0) * (Math.PI / 2));
    const w = s * 0.26;
    const colour = done ? '#2dd4bf' : isWet ? '#38bdf8' : '#64748b';
    g.strokeStyle = colour;
    g.lineWidth = w;
    g.lineCap = 'butt';
    g.beginPath();
    for (const [bit, dx, dy] of [
      [UP, 0, -1],
      [RIGHT, 1, 0],
      [DOWN, 0, 1],
      [LEFT, -1, 0],
    ] as const) {
      if (!(m & bit)) continue;
      g.moveTo(0, 0);
      g.lineTo((dx * s) / 2, (dy * s) / 2);
    }
    g.stroke();
    // Round the joint.
    g.fillStyle = colour;
    g.beginPath();
    g.arc(0, 0, w / 2, 0, Math.PI * 2);
    g.fill();
    const ends = [UP, RIGHT, DOWN, LEFT].filter((bit) => m & bit).length;
    if (i === b.source) {
      g.fillStyle = '#0ea5e9';
      g.strokeStyle = '#e0f2fe';
      g.lineWidth = 2;
      g.beginPath();
      g.roundRect(-s * 0.26, -s * 0.26, s * 0.52, s * 0.52, s * 0.1);
      g.fill();
      g.stroke();
    } else if (ends === 1) {
      // A tap at each dead end.
      g.fillStyle = isWet || done ? '#e0f2fe' : '#94a3b8';
      g.beginPath();
      g.arc(0, 0, s * 0.2, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = colour;
      g.beginPath();
      g.arc(0, 0, s * 0.1, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();
  };

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    g.fillStyle = palette.bg;
    g.fillRect(0, 0, W, H);
    const n = b.n;

    g.textBaseline = 'middle';
    g.textAlign = 'left';
    g.fillStyle = palette.text;
    g.font = '800 16px system-ui, sans-serif';
    g.fillText(S.turns(turns), 16, 24);
    g.textAlign = 'right';
    g.fillStyle = palette.muted;
    g.font = '600 13px system-ui, sans-serif';
    g.fillText(S.flow(water.size, n * n), W - 16, 24);
    g.textAlign = 'center';
    g.fillStyle = done ? palette.amber : palette.muted;
    g.font = done ? '800 15px system-ui, sans-serif' : '13px system-ui, sans-serif';
    g.fillText(done ? S.solved : S.goal, W / 2, 48);

    for (let i = 0; i < n * n; i++) drawTile(g, i);
    if (showCursor) {
      const s = cs();
      g.strokeStyle = palette.amber;
      g.lineWidth = 2.5;
      g.beginPath();
      g.roundRect(gx() + (cursor % n) * s + 1, GY + Math.floor(cursor / n) * s + 1, s - 2, s - 2, s * 0.16);
      g.stroke();
    }
    drawButton(g, HINT_BTN, S.hint, { state: done ? 'disabled' : 'normal', font: '700 15px system-ui, sans-serif', key: '1' });
    g.textBaseline = 'alphabetic';
  };

  const loop = createLoop(update, render);

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    const v = ctx.variant();
    level = v === 'easy' || v === 'hard' ? v : 'normal';
    b = generate(level, rng);
    tiles = [...b.tiles];
    spin = tiles.map(() => 0);
    locked = tiles.map(() => false);
    water = wet(b.n, tiles, b.source);
    cursor = b.source;
    showCursor = false;
    turns = 0;
    hints = 0;
    done = false;
    doneT = 0;
    score = 0;
    ctx.onScore(0);
    status();
    render();
  };
  reset();

  if (import.meta.env.DEV) {
    (window as unknown as { __waterworks?: () => { b: Board; tiles: number[] } }).__waterworks = () => ({ b, tiles });
  }

  return {
    start: () => loop.start(),
    pause: () => loop.stop(),
    resume: () => loop.start(),
    reset,
    resize: render,
    handleInput(a: InputAction) {
      if (done) return;
      if (a.type === 'pointer') {
        if (a.phase !== 'down') return;
        showCursor = false;
        if (hit(HINT_BTN, a.x, a.y)) return hint();
        const s = cs();
        const c = Math.floor((a.x - gx()) / s);
        const r = Math.floor((a.y - GY) / s);
        if (c >= 0 && c < b.n && r >= 0 && r < b.n) {
          cursor = r * b.n + c;
          turn(cursor);
        }
      } else if (a.type === 'direction' && a.pressed) {
        showCursor = true;
        const n = b.n;
        const r = Math.floor(cursor / n);
        const c = cursor % n;
        if (a.dir === 'up') cursor = ((r + n - 1) % n) * n + c;
        else if (a.dir === 'down') cursor = ((r + 1) % n) * n + c;
        else if (a.dir === 'left') cursor = r * n + ((c + n - 1) % n);
        else cursor = r * n + ((c + 1) % n);
      } else if (a.type === 'primary') {
        if (!showCursor) showCursor = true;
        else turn(cursor);
      } else if (a.type === 'digit' && a.value === 1) hint();
    },
    dispose: () => loop.stop(),
  };
}
