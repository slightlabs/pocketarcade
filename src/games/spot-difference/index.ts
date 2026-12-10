import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { palette, prepareContext, roundRectPath } from '../shared/canvas';
import { beep, haptic } from '../shared/sound';
import { pickStrings } from '../shared/i18n';
import { createRng } from '../shared/math';
import { drawButton, hit, type Btn } from '../shared/ui';
import { drawShape } from '../shared/shapes';
import type { Difficulty } from '../shared/difficulty';
import { ASPECT, SCENES, diffAt, generate, generateWith, points, sceneOf, scenePar, sceneStars, type Item, type Place, type Puzzle } from './logic';
import { readJSON, writeJSON } from '../../storage/safeStorage';
import { STRINGS } from './strings';

export const W = 360;
export const H = 580;
const PW = 336;
const PH = Math.round(PW * ASPECT);
const PX = (W - PW) / 2;
const TOP_Y = 40;
const BOT_Y = TOP_Y + PH + 14;
const HINT_BTN: Btn = { x: W / 2 - 60, y: H - 58, w: 120, h: 44 };
const KEY = 'spot-difference:walk';
type Screen = 'menu' | 'quick' | 'map' | 'walk' | 'cleared';
const PLACE_COL: Record<Place, string> = { meadow: '#86efac', beach: '#fde68a', night: '#6366f1', snow: '#e0f2fe' };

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
  let screen: Screen = 'menu';
  let lastMode: 'quick' | 'walk' | null = null;
  let si = 0;
  const stars: number[] = SCENES.map(() => 0);
  let restored = false;
  let hits: { x: number; y: number; w: number; h: number; on: () => void; off?: boolean }[] = [];
  let focus = 0;
  let clock = 0;
  const totalStars = () => stars.reduce((a, b) => a + b, 0);
  const unlocked = () => {
    const i = stars.findIndex((v) => v === 0);
    return i < 0 ? SCENES.length - 1 : i;
  };
  const place = (): Place => (screen === 'quick' ? 'meadow' : SCENES[si]!.place);

  const status = () => ctx.onStatus?.(screen === 'quick' ? S.status(level) : S.walkStatus(totalStars()));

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
        if (screen === 'walk') {
          stars[si] = Math.max(stars[si]!, sceneStars(si, time, wrong, hints));
          writeJSON(KEY, { stars });
          status();
        } else {
          score = points(level, time, wrong, hints);
          ctx.onScore(score);
        }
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
    clock += dt;
    if (screen !== 'quick' && screen !== 'walk') return;
    if (!done) time += dt;
    for (let k = 0; k < ringT.length; k++) if (ringT[k]! < 1) ringT[k] = Math.min(1, ringT[k]! + dt * 4);
    if (miss) {
      miss.t -= dt;
      if (miss.t <= 0) miss = null;
    }
    if (hintT > 0) hintT -= dt;
    if (done && screen === 'walk') {
      doneT += dt;
      if (doneT > 1.4) {
        screen = 'cleared';
        focus = 0;
      }
    } else if (done) {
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
    if (it.turn) {
      g.translate(x, y);
      g.rotate(it.turn);
      drawShape(g, it.shape, 0, 0, s, it.colour);
    } else drawShape(g, it.shape, x, y, s, it.colour);
    g.restore();
  };

  /** The place's landscape: the same in both pictures. */
  const backdrop = (g: CanvasRenderingContext2D, py: number, pl: Place) => {
    const X = (f: number) => PX + f * PW;
    const Y = (f: number) => py + f * PH;
    const sky = g.createLinearGradient(0, py, 0, py + PH);
    const skies: Record<Place, [string, string]> = { meadow: ['#bae6fd', '#e0f2fe'], beach: ['#7dd3fc', '#fef9c3'], night: ['#0f172a', '#312e81'], snow: ['#cbd5e1', '#f1f5f9'] };
    sky.addColorStop(0, skies[pl][0]);
    sky.addColorStop(1, skies[pl][1]);
    g.fillStyle = sky;
    g.fillRect(PX, py, PW, PH);
    const blob = (pts: [number, number, number][], col: string) => {
      g.fillStyle = col;
      for (const [cx, cy, r] of pts) {
        g.beginPath();
        g.arc(X(cx), Y(cy), r * PW, 0, Math.PI * 2);
        g.fill();
      }
    };
    const ground = (y0: number, y1: number, y2: number, col: string) => {
      g.fillStyle = col;
      g.beginPath();
      g.moveTo(PX, Y(y0));
      g.quadraticCurveTo(X(0.5), Y(y1), X(1), Y(y2));
      g.lineTo(X(1), Y(1));
      g.lineTo(PX, Y(1));
      g.closePath();
      g.fill();
    };
    if (pl === 'meadow') {
      blob([[0.2, 0.14, 0.05], [0.26, 0.12, 0.06], [0.72, 0.2, 0.045], [0.78, 0.18, 0.055]], 'rgba(255,255,255,0.85)');
      ground(0.62, 0.45, 0.55, '#86efac');
      ground(0.8, 0.68, 0.82, '#4ade80');
    } else if (pl === 'beach') {
      blob([[0.85, 0.15, 0.07]], '#fde047');
      g.fillStyle = '#0ea5e9';
      g.fillRect(PX, Y(0.42), PW, PH * 0.2);
      g.strokeStyle = 'rgba(255,255,255,0.6)';
      g.lineWidth = 2;
      for (let k = 0; k < 6; k++) {
        g.beginPath();
        g.arc(X(0.08 + k * 0.17), Y(0.5 + (k % 2) * 0.06), 0.025 * PW, Math.PI, 0);
        g.stroke();
      }
      ground(0.6, 0.55, 0.62, '#fde68a');
      ground(0.86, 0.8, 0.88, '#fcd34d');
    } else if (pl === 'night') {
      g.fillStyle = 'rgba(255,255,255,0.8)';
      for (let k = 0; k < 26; k++) g.fillRect(X(((k * 37) % 100) / 100), Y(((k * 53) % 60) / 100), 1.6, 1.6);
      blob([[0.16, 0.14, 0.06]], '#fef9c3');
      blob([[0.19, 0.12, 0.055]], '#121a3a');
      ground(0.68, 0.55, 0.7, '#1e3a8a');
      ground(0.85, 0.78, 0.86, '#172554');
    } else {
      g.fillStyle = 'rgba(255,255,255,0.9)';
      for (let k = 0; k < 30; k++) {
        g.beginPath();
        g.arc(X(((k * 41) % 100) / 100), Y(((k * 67) % 70) / 100), 1.8, 0, Math.PI * 2);
        g.fill();
      }
      g.fillStyle = '#94a3b8';
      g.beginPath();
      g.moveTo(X(0), Y(0.6));
      g.lineTo(X(0.25), Y(0.3));
      g.lineTo(X(0.45), Y(0.58));
      g.lineTo(X(0.7), Y(0.25));
      g.lineTo(X(1), Y(0.6));
      g.fill();
      ground(0.6, 0.5, 0.62, '#f8fafc');
      ground(0.84, 0.76, 0.86, '#e2e8f0');
    }
  };

  const drawPicture = (g: CanvasRenderingContext2D, py: number, items: (Item | null)[]) => {
    g.save();
    g.beginPath();
    g.roundRect(PX, py, PW, PH, 12);
    g.clip();
    backdrop(g, py, place());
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

  const renderBoard = (g: CanvasRenderingContext2D) => {
    g.fillStyle = palette.bg;
    g.fillRect(0, 0, W, H);

    g.textBaseline = 'middle';
    g.textAlign = 'left';
    g.fillStyle = palette.text;
    g.font = '800 17px system-ui, sans-serif';
    g.fillText(S.found(found.size, p.diffs.length), 14, 20);
    if (screen === 'walk') text(g, S.scene(si + 1, scenePar(si)), W / 2, 20, '700 12px system-ui, sans-serif', '#fcd34d');
    g.textAlign = 'right';
    g.fillStyle = done ? palette.amber : palette.muted;
    g.font = '700 14px system-ui, sans-serif';
    const s = Math.floor(time);
    g.fillText(done ? S.allFound : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`, W - 14, 20);

    drawPicture(g, TOP_Y, p.a);
    drawPicture(g, BOT_Y, p.b);
    drawButton(g, HINT_BTN, S.hint, { state: done ? 'disabled' : 'normal', font: '700 15px system-ui, sans-serif' });
  };

  const text = (g: CanvasRenderingContext2D, t: string, x: number, y: number, font: string, col: string, align: CanvasTextAlign = 'center', max?: number) => {
    g.font = font;
    g.fillStyle = col;
    g.textAlign = align;
    g.textBaseline = 'middle';
    g.fillText(t, x, y, max);
  };
  const button = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, label: string, col: string, on: () => void) => {
    g.fillStyle = col;
    roundRectPath(g, x, y, w, h, 14);
    g.fill();
    if (showCursor && hits.length === focus) {
      g.strokeStyle = palette.amber;
      g.lineWidth = 3;
      g.stroke();
    }
    text(g, label, x + w / 2, y + h / 2 + 1, '800 18px system-ui, sans-serif', '#fff', 'center', w - 10);
    hits.push({ x, y, w, h, on });
  };
  const renderMenu = (g: CanvasRenderingContext2D) => {
    g.fillStyle = palette.bg;
    g.fillRect(0, 0, W, H);
    // Two little postcards, one with a difference blinking.
    for (const [k, dx] of [[0, -78], [1, 78]] as const) {
      g.save();
      g.translate(W / 2 + dx, 120);
      g.rotate(k ? 0.06 : -0.06);
      g.fillStyle = '#f8fafc';
      g.fillRect(-66, -50, 132, 100);
      g.fillStyle = '#bae6fd';
      g.fillRect(-60, -44, 120, 60);
      g.fillStyle = '#4ade80';
      g.fillRect(-60, 6, 120, 38);
      drawShape(g, 'flower', -30, 0, 34);
      drawShape(g, 'star', 26, -20, 26);
      if (!k || Math.sin(clock * 3) > 0) drawShape(g, 'heart', 26, 22, 26, k ? '#3b82f6' : undefined);
      g.restore();
    }
    text(g, S.title, W / 2, 220, '900 30px Georgia, serif', '#fef3c7');
    button(g, 50, 258, W - 100, 58, S.walk(totalStars(), SCENES.length * 3), '#7c3aed', openMap);
    text(g, S.walkHint, W / 2, 332, '600 12px system-ui, sans-serif', '#ddd6fe', 'center', W - 30);
    button(g, 50, 360, W - 100, 54, S.quick, '#2563eb', startQuick);
    text(g, S.quickHint, W / 2, 430, '600 12px system-ui, sans-serif', '#bfdbfe', 'center', W - 30);
  };
  const renderMap = (g: CanvasRenderingContext2D) => {
    g.fillStyle = palette.bg;
    g.fillRect(0, 0, W, H);
    text(g, S.walkTitle, W / 2, 30, '900 24px Georgia, serif', '#fef3c7');
    text(g, `★ ${totalStars()} / ${SCENES.length * 3}`, W / 2, 56, '800 14px system-ui, sans-serif', '#fde047');
    const top = unlocked();
    for (let r = 0; r < 4; r++) {
      const pl = SCENES[r * 3]!.place;
      text(g, S.places[pl], 16, 82 + r * 114, '800 13px system-ui, sans-serif', PLACE_COL[pl], 'left');
      for (let c = 0; c < 3; c++) {
        const i = r * 3 + c;
        const x = 16 + c * 112;
        const y = 94 + r * 114;
        const can = i <= top;
        g.fillStyle = can ? PLACE_COL[pl] : 'rgba(255,255,255,0.08)';
        roundRectPath(g, x, y, 104, 88, 14);
        g.fill();
        if (showCursor && hits.length === focus) {
          g.strokeStyle = palette.amber;
          g.lineWidth = 3;
          g.stroke();
        }
        if (can) {
          const dark = pl === 'night' ? '#e0e7ff' : '#1e293b';
          text(g, String(i + 1), x + 52, y + 30, '900 24px system-ui, sans-serif', dark);
          for (let k = 0; k < 3; k++) text(g, '★', x + 34 + k * 18, y + 66, '900 16px system-ui, sans-serif', k < stars[i]! ? '#f59e0b' : 'rgba(51,65,85,0.25)');
        } else text(g, '🔒', x + 52, y + 44, '20px system-ui, sans-serif', '#fff');
        hits.push({ x, y, w: 104, h: 88, off: !can, on: () => startScene(i) });
      }
    }
    button(g, 120, H - 40, W - 240, 32, S.back, '#334155', () => {
      screen = 'menu';
      focus = 0;
    });
  };
  const renderCleared = (g: CanvasRenderingContext2D) => {
    renderBoard(g);
    g.fillStyle = 'rgba(11,21,48,0.86)';
    g.fillRect(0, 150, W, 280);
    const n = sceneStars(si, time, wrong, hints);
    text(g, S.cleared, W / 2, 184, '900 28px Georgia, serif', '#fef3c7');
    for (let k = 0; k < 3; k++) text(g, '★', W / 2 + (k - 1) * 48, 228, '900 40px system-ui, sans-serif', k < n ? '#fde047' : 'rgba(255,255,255,0.2)');
    const sec = Math.round(time);
    text(g, S.summary(`${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`, wrong, hints), W / 2, 266, '700 13px system-ui, sans-serif', '#e2e8f0', 'center', W - 20);
    if (si + 1 < SCENES.length) button(g, 70, 290, W - 140, 48, S.next, '#16a34a', () => startScene(si + 1));
    else button(g, 70, 290, W - 140, 48, S.again, '#16a34a', () => startScene(si));
    button(g, 70, 350, W - 140, 42, S.map, '#334155', openMap);
  };

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    hits = [];
    if (screen === 'menu') renderMenu(g);
    else if (screen === 'map') renderMap(g);
    else if (screen === 'cleared') renderCleared(g);
    else renderBoard(g);
    g.textBaseline = 'alphabetic';
  };

  const loop = createLoop(update, render);

  const begin = (puzzle: Puzzle) => {
    p = puzzle;
    found = new Set();
    ringT = p.diffs.map(() => 1);
    miss = null;
    hintIdx = -1;
    hintT = 0;
    cursor = keyOrder()[0]!;
    wrong = 0;
    hints = 0;
    time = 0;
    done = false;
    doneT = 0;
    score = 0;
    ctx.onScore(0);
    status();
  };
  const startQuick = () => {
    lastMode = 'quick';
    screen = 'quick';
    const v = ctx.variant();
    level = v === 'easy' || v === 'hard' ? v : 'normal';
    begin(generate(level, rng));
  };
  const startScene = (i: number) => {
    lastMode = 'walk';
    si = i;
    screen = 'walk';
    begin(generateWith(sceneOf(i), rng));
  };
  const openMap = () => {
    lastMode = 'walk';
    screen = 'map';
    focus = unlocked();
    status();
  };

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    if (!restored) {
      restored = true;
      const saved = readJSON<{ stars?: number[] } | null>(KEY, null);
      if (saved && Array.isArray(saved.stars)) saved.stars.forEach((v, i) => i < SCENES.length && (stars[i] = Math.max(0, Math.min(3, v | 0))));
    }
    showCursor = false;
    // Play again goes straight back to the mode you were playing.
    if (lastMode === 'quick') startQuick();
    else if (lastMode === 'walk') openMap();
    else {
      screen = 'menu';
      focus = 0;
      ctx.onScore(0);
      status();
    }
    render();
  };
  reset();

  if (import.meta.env.DEV) {
    Object.assign(window, { __spot: () => ({ p, found, stars, startScene, startQuick }) });
  }

  return {
    start: () => loop.start(),
    pause: () => loop.stop(),
    resume: () => loop.start(),
    reset,
    resize: render,
    handleInput(a: InputAction) {
      if (!loop.running) return;
      if (screen !== 'quick' && screen !== 'walk') {
        if (a.type === 'pointer') {
          if (a.phase !== 'down') return;
          showCursor = false;
          for (let i = hits.length - 1; i >= 0; i--) {
            const h = hits[i]!;
            if (a.x >= h.x && a.x <= h.x + h.w && a.y >= h.y && a.y <= h.y + h.h) {
              if (!h.off) h.on();
              return;
            }
          }
        } else if (a.type === 'direction' && a.pressed) {
          showCursor = true;
          const n = Math.max(1, hits.length);
          focus = (focus + (a.dir === 'up' || a.dir === 'left' ? n - 1 : 1)) % n;
        } else if (a.type === 'primary') {
          showCursor = true;
          const h = hits[Math.min(Math.max(0, focus), hits.length - 1)];
          if (h && !h.off) h.on();
        }
        return;
      }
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
