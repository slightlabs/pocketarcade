import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { palette, prepareContext } from '../shared/canvas';
import { beep, haptic } from '../shared/sound';
import { pickStrings } from '../shared/i18n';
import { createRng } from '../shared/math';
import { drawButton, hit, type Btn } from '../shared/ui';
import { drawShape } from '../shared/shapes';
import type { Difficulty } from '../shared/difficulty';
import { ASPECT, diffAt, generate, points, type Item, type Puzzle } from './logic';
import { STRINGS } from './strings';

export const W = 360;
export const H = 580;
const PW = 336;
const PH = Math.round(PW * ASPECT);
const PX = (W - PW) / 2;
const TOP_Y = 40;
const BOT_Y = TOP_Y + PH + 14;
const HINT_BTN: Btn = { x: W / 2 - 60, y: H - 58, w: 120, h: 44 };

export default function createSpotDifference(ctx: GameContext): Game {
  let S = pickStrings(STRINGS, ctx.locale());
  const rng = createRng();
  let level: Difficulty = 'normal';
  let p: Puzzle = generate(level, rng);
  let found = new Set<number>();
  /** Ring grow-in per found difference. */
  let ringT: number[] = [];
  let miss: { x: number; y: number; py: number; t: number } | null = null;
  let hintIdx = -1;
  let hintT = 0;
  let cursor = 0;
  let showCursor = false;
  let wrong = 0;
  let hints = 0;
  let time = 0;
  let done = false;
  let doneT = 0;
  let score = 0;

  const status = () => ctx.onStatus?.(S.status(level));

  /** Objects ordered left to right, for keyboard stepping. */
  const keyOrder = () => p.a.map((_, i) => i).sort((x, y) => p.a[x]!.x - p.a[y]!.x || p.a[x]!.y - p.a[y]!.y);

  const tryAt = (u: number, v: number, py: number) => {
    if (done) return;
    const k = diffAt(p, u, v, found);
    if (k >= 0) {
      found.add(k);
      ringT[k] = 0;
      if (k === hintIdx) hintT = 0;
      beep(ctx.settings.sound, 700 + found.size * 60, 90, 'triangle', 0.045);
      haptic(ctx.settings.vibration, 20);
      if (found.size === p.diffs.length) {
        done = true;
        doneT = 0;
        score = points(level, time, wrong, hints);
        ctx.onScore(score);
        setTimeout(() => beep(ctx.settings.sound, 1046, 260, 'triangle', 0.045), 160);
      }
    } else {
      wrong++;
      miss = { x: u, y: v, py, t: 0.6 };
      beep(ctx.settings.sound, 200, 80, 'sine', 0.03);
    }
  };

  const hint = () => {
    if (done) return;
    const left = p.diffs.map((_, k) => k).filter((k) => !found.has(k));
    if (!left.length) return;
    hintIdx = left[Math.floor(rng() * left.length)]!;
    hintT = 2.2;
    hints++;
    beep(ctx.settings.sound, 620, 60, 'triangle', 0.03);
  };

  const update = (dt: number) => {
    if (!done) time += dt;
    for (let k = 0; k < ringT.length; k++) if (ringT[k]! < 1) ringT[k] = Math.min(1, ringT[k]! + dt * 4);
    if (miss) {
      miss.t -= dt;
      if (miss.t <= 0) miss = null;
    }
    if (hintT > 0) hintT -= dt;
    if (done) {
      doneT += dt;
      if (doneT > 1.8) {
        loop.stop();
        render();
        ctx.onShareText?.(S.share(level, Math.round(time), wrong));
        ctx.onGameOver(score);
      }
    }
  };

  const drawItem = (g: CanvasRenderingContext2D, it: Item, py: number) => {
    const x = PX + it.x * PW;
    const y = py + it.y * PW * ASPECT;
    const s = it.size * PW;
    g.save();
    g.shadowColor = 'rgba(0,0,0,0.25)';
    g.shadowOffsetY = 2;
    g.shadowBlur = 3;
    drawShape(g, it.shape, x, y, s, it.colour);
    g.restore();
  };

  const drawPicture = (g: CanvasRenderingContext2D, py: number, items: (Item | null)[]) => {
    g.save();
    g.beginPath();
    g.roundRect(PX, py, PW, PH, 12);
    g.clip();
    const sky = g.createLinearGradient(0, py, 0, py + PH);
    sky.addColorStop(0, '#bae6fd');
    sky.addColorStop(1, '#e0f2fe');
    g.fillStyle = sky;
    g.fillRect(PX, py, PW, PH);
    // Clouds and hills: the same in both pictures.
    g.fillStyle = 'rgba(255,255,255,0.85)';
    for (const [cx, cy, r] of [
      [0.2, 0.14, 0.05],
      [0.26, 0.12, 0.06],
      [0.72, 0.2, 0.045],
      [0.78, 0.18, 0.055],
    ] as const) {
      g.beginPath();
      g.arc(PX + cx * PW, py + cy * PH, r * PW, 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = '#86efac';
    g.beginPath();
    g.moveTo(PX, py + PH * 0.62);
    g.quadraticCurveTo(PX + PW * 0.3, py + PH * 0.45, PX + PW * 0.6, py + PH * 0.6);
    g.quadraticCurveTo(PX + PW * 0.85, py + PH * 0.7, PX + PW, py + PH * 0.55);
    g.lineTo(PX + PW, py + PH);
    g.lineTo(PX, py + PH);
    g.closePath();
    g.fill();
    g.fillStyle = '#4ade80';
    g.beginPath();
    g.moveTo(PX, py + PH * 0.8);
    g.quadraticCurveTo(PX + PW * 0.5, py + PH * 0.68, PX + PW, py + PH * 0.82);
    g.lineTo(PX + PW, py + PH);
    g.lineTo(PX, py + PH);
    g.closePath();
    g.fill();
    for (const it of items) if (it) drawItem(g, it, py);

    // Found rings, hint pulse, miss cross.
    p.diffs.forEach((d, k) => {
      const it = p.a[d.index]!;
      const big = Math.max(it.size, p.b[d.index]?.size ?? 0) * PW;
      const x = PX + it.x * PW;
      const y = py + it.y * PW * ASPECT;
      if (found.has(k)) {
        g.strokeStyle = done ? '#f59e0b' : '#16a34a';
        g.lineWidth = 3.5;
        g.beginPath();
        g.arc(x, y, (big / 2 + 7) * (0.6 + 0.4 * (ringT[k] ?? 1)), 0, Math.PI * 2);
        g.stroke();
      } else if (k === hintIdx && hintT > 0) {
        const pulse = 0.5 + 0.5 * Math.sin(hintT * 10);
        g.strokeStyle = `rgba(234,88,12,${0.5 + 0.5 * pulse})`;
        g.lineWidth = 3;
        g.setLineDash([6, 5]);
        g.beginPath();
        g.arc(x, y, big / 2 + 14 + pulse * 4, 0, Math.PI * 2);
        g.stroke();
        g.setLineDash([]);
      }
    });
    if (miss && miss.py === py) {
      const x = PX + miss.x * PW;
      const y = py + miss.y * PH;
      g.strokeStyle = `rgba(220,38,38,${Math.min(1, miss.t * 2)})`;
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(x - 9, y - 9);
      g.lineTo(x + 9, y + 9);
      g.moveTo(x + 9, y - 9);
      g.lineTo(x - 9, y + 9);
      g.stroke();
    }
    if (showCursor) {
      const it = p.a[cursor]!;
      g.strokeStyle = '#0f172a';
      g.lineWidth = 2;
      g.setLineDash([4, 3]);
      g.beginPath();
      g.arc(PX + it.x * PW, py + it.y * PW * ASPECT, (it.size * PW) / 2 + 9, 0, Math.PI * 2);
      g.stroke();
      g.setLineDash([]);
    }
    g.restore();
  };

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    g.fillStyle = palette.bg;
    g.fillRect(0, 0, W, H);

    g.textBaseline = 'middle';
    g.textAlign = 'left';
    g.fillStyle = palette.text;
    g.font = '800 17px system-ui, sans-serif';
    g.fillText(S.found(found.size, p.diffs.length), 14, 20);
    g.textAlign = 'right';
    g.fillStyle = done ? palette.amber : palette.muted;
    g.font = '700 14px system-ui, sans-serif';
    const s = Math.floor(time);
    g.fillText(done ? S.allFound : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`, W - 14, 20);

    drawPicture(g, TOP_Y, p.a);
    drawPicture(g, BOT_Y, p.b);
    drawButton(g, HINT_BTN, S.hint, { state: done ? 'disabled' : 'normal', font: '700 15px system-ui, sans-serif' });
    g.textBaseline = 'alphabetic';
  };

  const loop = createLoop(update, render);

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    const v = ctx.variant();
    level = v === 'easy' || v === 'hard' ? v : 'normal';
    p = generate(level, rng);
    found = new Set();
    ringT = p.diffs.map(() => 1);
    miss = null;
    hintIdx = -1;
    hintT = 0;
    cursor = keyOrder()[0]!;
    showCursor = false;
    wrong = 0;
    hints = 0;
    time = 0;
    done = false;
    doneT = 0;
    score = 0;
    ctx.onScore(0);
    status();
    render();
  };
  reset();

  if (import.meta.env.DEV) {
    (window as unknown as { __spot?: () => { p: Puzzle; found: Set<number> } }).__spot = () => ({ p, found });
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
        for (const py of [TOP_Y, BOT_Y])
          if (a.x >= PX && a.x <= PX + PW && a.y >= py && a.y <= py + PH) return tryAt((a.x - PX) / PW, (a.y - py) / PH, py);
      } else if (a.type === 'direction' && a.pressed) {
        showCursor = true;
        const order = keyOrder();
        const at = order.indexOf(cursor);
        const step = a.dir === 'right' || a.dir === 'down' ? 1 : -1;
        cursor = order[(at + step + order.length) % order.length]!;
      } else if (a.type === 'primary') {
        if (!showCursor) {
          showCursor = true;
          return;
        }
        const it = p.a[cursor]!;
        tryAt(it.x, it.y, BOT_Y);
      } else if (a.type === 'digit' && a.value === 1) hint();
    },
    dispose: () => loop.stop(),
  };
}
