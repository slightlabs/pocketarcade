import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { palette, prepareContext, roundRectPath } from '../shared/canvas';
import { createRng } from '../shared/math';
import { beep, haptic } from '../shared/sound';
import { toDifficulty } from '../shared/difficulty';
import { createMinesState, dailySetup, fieldSetup, FIELDS, flagsLeft, reveal, toggleFlag, TOUR_LIVES, type MinesState } from './logic';
import { readJSON, writeJSON } from '../../storage/safeStorage';
import { dailyRng } from '../shared/daily';
import { pickStrings } from '../shared/i18n';
import { STRINGS } from './strings';

export const W = 360;
export const H = 620;
const TOP = 52;
const MODE = { y: H - 52, h: 40 };
const LONG_PRESS = 0.38;
const NUM_COLORS = ['', '#60a5fa', '#4ade80', '#f87171', '#c084fc', '#fbbf24', '#2dd4bf', '#f472b6', '#e2e8f0'];

const KEY = 'mines:tour';
type Screen = 'menu' | 'classic' | 'map' | 'field' | 'end' | 'daily';

function drawHeart(g: CanvasRenderingContext2D, x: number, y: number, r: number, full: boolean): void {
  g.fillStyle = full ? '#f43f5e' : 'rgba(148,163,184,0.3)';
  g.beginPath();
  g.moveTo(x, y + r * 0.9);
  g.bezierCurveTo(x - r * 1.6, y - r * 0.2, x - r * 0.6, y - r * 1.3, x, y - r * 0.4);
  g.bezierCurveTo(x + r * 0.6, y - r * 1.3, x + r * 1.6, y - r * 0.2, x, y + r * 0.9);
  g.fill();
}

const fmtTime = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;

function drawFlag(g: CanvasRenderingContext2D, x: number, y: number, size: number): void {
  g.strokeStyle = '#e2e8f0';
  g.lineWidth = Math.max(1.5, size * 0.07);
  g.beginPath();
  g.moveTo(x - size * 0.12, y + size * 0.3);
  g.lineTo(x - size * 0.12, y - size * 0.3);
  g.stroke();
  g.fillStyle = '#f87171';
  g.beginPath();
  g.moveTo(x - size * 0.1, y - size * 0.3);
  g.lineTo(x + size * 0.28, y - size * 0.14);
  g.lineTo(x - size * 0.1, y + 0.02 * size);
  g.fill();
}

function drawMine(g: CanvasRenderingContext2D, x: number, y: number, size: number): void {
  g.strokeStyle = '#0f172a';
  g.lineWidth = Math.max(1.5, size * 0.07);
  g.beginPath();
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 4;
    g.moveTo(x - Math.cos(a) * size * 0.34, y - Math.sin(a) * size * 0.34);
    g.lineTo(x + Math.cos(a) * size * 0.34, y + Math.sin(a) * size * 0.34);
  }
  g.stroke();
  g.fillStyle = '#0f172a';
  g.beginPath();
  g.arc(x, y, size * 0.24, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = 'rgba(255,255,255,0.7)';
  g.beginPath();
  g.arc(x - size * 0.08, y - size * 0.08, size * 0.06, 0, Math.PI * 2);
  g.fill();
}

export default function createMines(ctx: GameContext): Game {
  let S = pickStrings(STRINGS, ctx.locale());
  const rng = createRng();
  let s: MinesState = createMinesState(rng, toDifficulty(ctx.variant()));
  let screen: Screen = 'menu';
  let lastMode: 'classic' | 'field' | null = null;
  let fi = 0;
  const stars: number[] = FIELDS.map(() => 0);
  let restored = false;
  let hits: { x: number; y: number; w: number; h: number; on: () => void; off?: boolean }[] = [];
  let mfocus = 0;
  let showMFocus = false;
  let shake = 0;
  let clock = 0;
  const totalStars = () => stars.reduce((a, b) => a + b, 0);
  const unlocked = () => {
    const i = stars.findIndex((v) => v === 0);
    return i < 0 ? FIELDS.length - 1 : i;
  };
  const playing = () => screen === 'classic' || screen === 'field' || screen === 'daily';
  let flagMode = false;
  let press: { i: number; t: number; done: boolean; x: number; y: number } | null = null;
  let cursor = 0;
  let keyboard = false;
  let ripple: { cells: Map<number, number>; t: number } | null = null;
  let endT = -1;

  const geom = () => {
    const cell = Math.floor(Math.min((W - 12) / s.cols, (MODE.y - TOP - 10) / s.rows));
    const bx = (W - cell * s.cols) / 2;
    return { cell, bx, by: TOP };
  };
  const status = () => ctx.onStatus?.(screen === 'menu' || screen === 'map' || screen === 'end' ? S.tourStatus(totalStars()) : S.status(flagsLeft(s)));

  const doReveal = (i: number) => {
    const res = reveal(s, i);
    const sound = ctx.settings.sound;
    if (res.hit) {
      // A heart lost: the mine is marked and play goes on.
      beep(sound, 120, 260, 'sawtooth');
      haptic(ctx.settings.vibration, [40, 30, 60]);
      shake = 0.4;
    } else if (res.boom) {
      beep(sound, 90, 500, 'sawtooth');
      haptic(ctx.settings.vibration, [60, 40, 120]);
      endT = 0;
    } else if (res.opened.length) {
      beep(sound, 440 + Math.min(res.opened.length, 30) * 10, 40, 'triangle');
      // Opened cells fade in outwards from the tap.
      const cx = i % s.cols;
      const cy = Math.floor(i / s.cols);
      const m = new Map<number, number>();
      for (const j of res.opened) m.set(j, Math.hypot((j % s.cols) - cx, Math.floor(j / s.cols) - cy) * 0.025);
      ripple = { cells: m, t: 0 };
      if (res.won) {
        beep(sound, 988, 300, 'triangle');
        haptic(ctx.settings.vibration, [20, 40, 20, 40, 40]);
        endT = 0;
      }
    }
    if (screen !== 'field') ctx.onScore(s.score);
    status();
  };

  const doFlag = (i: number) => {
    if (toggleFlag(s, i)) {
      beep(ctx.settings.sound, s.flag[i] ? 660 : 330, 30, 'square');
      haptic(ctx.settings.vibration, 15);
      status();
    }
  };

  const update = (dt: number) => {
    clock += dt;
    if (shake > 0) shake = Math.max(0, shake - dt);
    if (!playing()) return;
    if (s.started && !s.lost && !s.won) s.time += dt;
    if (ripple) {
      ripple.t += dt;
      if (ripple.t > 1) ripple = null;
    }
    // Long press flags (or digs, in flag mode).
    if (press && !press.done) {
      press.t += dt;
      if (press.t >= LONG_PRESS) {
        press.done = true;
        if (flagMode) doReveal(press.i);
        else doFlag(press.i);
      }
    }
    if (endT >= 0) {
      endT += dt;
      if (endT > 1.4 && screen === 'field') {
        endT = -1;
        if (s.won) {
          stars[fi] = Math.max(stars[fi]!, s.lives);
          writeJSON(KEY, { stars });
        }
        screen = 'end';
        mfocus = 0;
        status();
      } else if (endT > 1.4) {
        endT = -1;
        loop.stop();
        render();
        ctx.onGameOver(s.score);
      }
    }
  };

  const renderBoard = (g: CanvasRenderingContext2D) => {
    g.fillStyle = palette.bg;
    g.fillRect(0, 0, W, H);
    const { cell, bx, by } = geom();
    if (s.lives > 1 || screen !== 'classic') {
      const lives = screen === 'classic' ? 1 : TOUR_LIVES;
      for (let k = 0; k < lives; k++) drawHeart(g, W / 2 - (lives - 1) * 12 + k * 24, 22, 8, k < s.lives);
      if (screen === 'field') {
        g.fillStyle = '#93c5fd';
        g.font = '700 11px system-ui, sans-serif';
        g.textAlign = 'center';
        g.fillText(S.field(fi + 1), W / 2, 44);
      } else if (screen === 'daily') {
        g.fillStyle = '#93c5fd';
        g.font = '700 11px system-ui, sans-serif';
        g.textAlign = 'center';
        g.fillText(S.daily, W / 2, 44);
      }
    }
    g.save();
    if (shake > 0) g.translate(Math.sin(shake * 70) * 6 * shake, 0);

    drawFlag(g, bx + 12, 26, 26);
    g.fillStyle = palette.text;
    g.font = '700 18px ui-monospace, Menlo, monospace';
    g.textAlign = 'left';
    g.fillText(String(flagsLeft(s)), bx + 28, 32);
    g.textAlign = 'right';
    g.fillStyle = palette.muted;
    g.fillText(fmtTime(s.time), W - bx, 32);
    if ((s.won || s.lost) && screen === 'classic') {
      g.textAlign = 'center';
      g.fillStyle = s.won ? palette.amber : palette.red;
      g.fillText(s.won ? S.cleared : S.boom, W / 2, 32);
    }

    const n = s.cols * s.rows;
    for (let i = 0; i < n; i++) {
      const x = bx + (i % s.cols) * cell;
      const y = by + Math.floor(i / s.cols) * cell;
      if (s.hole[i]) continue;
      const delay = ripple?.cells.get(i);
      const shownOpen = s.open[i] && (delay === undefined || ripple!.t >= delay);
      if (!shownOpen) {
        const grad = g.createLinearGradient(x, y, x, y + cell);
        grad.addColorStop(0, '#41639a');
        grad.addColorStop(1, '#2c4a7c');
        g.fillStyle = grad;
        roundRectPath(g, x + 1, y + 1, cell - 2, cell - 2, cell * 0.16);
        g.fill();
        if (press && press.i === i && !press.done) {
          g.fillStyle = `rgba(255,255,255,${0.1 + 0.3 * (press.t / LONG_PRESS)})`;
          g.fill();
        }
        if (s.flag[i]) drawFlag(g, x + cell / 2, y + cell / 2, cell);
        else if (s.lost && s.mine[i]) drawMine(g, x + cell / 2, y + cell / 2, cell);
        if (s.lost && s.flag[i] && !s.mine[i]) {
          g.strokeStyle = palette.red;
          g.lineWidth = 2;
          g.beginPath();
          g.moveTo(x + cell * 0.2, y + cell * 0.2);
          g.lineTo(x + cell * 0.8, y + cell * 0.8);
          g.stroke();
        }
        continue;
      }
      g.fillStyle = i === s.boom ? '#dc2626' : '#0e1a3a';
      g.fillRect(x + 0.5, y + 0.5, cell - 1, cell - 1);
      if (s.mine[i]) drawMine(g, x + cell / 2, y + cell / 2, cell);
      else if (s.count[i]) {
        g.fillStyle = NUM_COLORS[s.count[i]!]!;
        g.font = `800 ${Math.round(cell * 0.56)}px ui-monospace, Menlo, monospace`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(String(s.count[i]), x + cell / 2, y + cell / 2 + 1);
        g.textBaseline = 'alphabetic';
      }
    }
    g.restore();
    if (keyboard) {
      g.strokeStyle = palette.amber;
      g.lineWidth = 2.5;
      g.strokeRect(bx + (cursor % s.cols) * cell + 1, by + Math.floor(cursor / s.cols) * cell + 1, cell - 2, cell - 2);
    }

    // Dig / Flag switch.
    const half = (W - 2 * bx) / 2;
    [0, 1].forEach((k) => {
      const on = (k === 1) === flagMode;
      g.fillStyle = on ? palette.cyan : 'rgba(255,255,255,0.08)';
      roundRectPath(g, bx + k * half + (k ? 4 : 0), MODE.y, half - 4, MODE.h, 12);
      g.fill();
      g.fillStyle = on ? '#042f2e' : palette.text;
      g.font = '700 15px system-ui, sans-serif';
      g.textAlign = 'center';
      g.fillText(k ? S.flag : S.dig, bx + k * half + half / 2, MODE.y + 26);
    });
    if (!s.started) {
      g.fillStyle = palette.muted;
      g.font = '13px system-ui, sans-serif';
      g.fillText(screen === 'classic' ? S.start : S.startHearts, W / 2, MODE.y - 8);
    }
  };

  const label = (g: CanvasRenderingContext2D, t: string, x: number, y: number, font: string, col: string, align: CanvasTextAlign = 'center') => {
    g.font = font;
    g.fillStyle = col;
    g.textAlign = align;
    g.textBaseline = 'middle';
    g.fillText(t, x, y);
    g.textBaseline = 'alphabetic';
  };
  const button = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, t: string, col: string, on: () => void) => {
    g.fillStyle = col;
    roundRectPath(g, x, y, w, h, 14);
    g.fill();
    if (showMFocus && hits.length === mfocus) {
      g.strokeStyle = palette.amber;
      g.lineWidth = 3;
      g.stroke();
    }
    label(g, t, x + w / 2, y + h / 2 + 1, '800 17px system-ui, sans-serif', '#fff');
    hits.push({ x, y, w, h, on });
  };
  /** A small picture of a field's shape. */
  const miniField = (g: CanvasRenderingContext2D, i: number, x: number, y: number, size: number, on: boolean) => {
    const st = fieldSetup(i);
    const c = size / Math.max(st.cols, st.rows);
    const ox = x + (size - c * st.cols) / 2;
    const oy = y + (size - c * st.rows) / 2;
    g.fillStyle = on ? '#41639a' : 'rgba(148,163,184,0.25)';
    st.hole.forEach((h, k) => !h && g.fillRect(ox + (k % st.cols) * c, oy + Math.floor(k / st.cols) * c, c - 0.6, c - 0.6));
  };
  const renderMenu = (g: CanvasRenderingContext2D) => {
    g.fillStyle = palette.bg;
    g.fillRect(0, 0, W, H);
    miniField(g, 4, W / 2 - 70, 60, 140, true);
    drawFlag(g, W / 2 - 4, 120 + (ctx.settings.reducedMotion ? 0 : Math.sin(clock * 2) * 3), 40);
    label(g, S.title, W / 2, 250, '900 34px Georgia, serif', '#e2e8f0');
    button(g, 50, 290, W - 100, 58, S.tour(totalStars(), FIELDS.length * 3), '#be123c', openMap);
    label(g, S.tourHint, W / 2, 364, '600 12px system-ui, sans-serif', '#fecdd3');
    button(g, 50, 392, W - 100, 54, S.classic, '#2c4a7c', startClassic);
    label(g, S.classicHint, W / 2, 462, '600 12px system-ui, sans-serif', '#bfdbfe');
  };
  const renderMap = (g: CanvasRenderingContext2D) => {
    g.fillStyle = palette.bg;
    g.fillRect(0, 0, W, H);
    label(g, S.tourTitle, W / 2, 30, '900 24px Georgia, serif', '#e2e8f0');
    label(g, `★ ${totalStars()} / ${FIELDS.length * 3}`, W / 2, 56, '800 13px system-ui, sans-serif', '#fde047');
    const top = unlocked();
    for (let i = 0; i < FIELDS.length; i++) {
      const x = 18 + (i % 3) * 112;
      const y = 74 + Math.floor(i / 3) * 102;
      const can = i <= top;
      g.fillStyle = can ? '#1e293b' : 'rgba(255,255,255,0.04)';
      roundRectPath(g, x, y, 100, 94, 12);
      g.fill();
      if (showMFocus && hits.length === mfocus) {
        g.strokeStyle = palette.amber;
        g.lineWidth = 3;
        g.stroke();
      }
      miniField(g, i, x + 22, y + 8, 56, can);
      label(g, can ? String(i + 1) : '🔒', x + 12, y + 14, '800 12px system-ui, sans-serif', '#e2e8f0');
      if (can) for (let k = 0; k < 3; k++) drawHeart(g, x + 32 + k * 18, y + 80, 6, k < stars[i]!);
      hits.push({ x, y, w: 100, h: 94, off: !can, on: () => startField(i) });
    }
    button(g, 120, H - 46, W - 240, 34, S.back, '#334155', () => {
      screen = 'menu';
      mfocus = 0;
    });
  };
  const renderEnd = (g: CanvasRenderingContext2D) => {
    renderBoard(g);
    g.fillStyle = 'rgba(8,12,30,0.86)';
    g.fillRect(0, 170, W, 270);
    label(g, s.won ? S.fieldClear : S.fieldLost, W / 2, 206, '900 26px Georgia, serif', s.won ? '#fde68a' : '#fca5a5');
    if (s.won) for (let k = 0; k < 3; k++) drawHeart(g, W / 2 + (k - 1) * 46, 252, 15, k < s.lives);
    label(g, `${fmtTime(s.time)}${s.hits ? ` · ${S.hitsLine(s.hits)}` : ''}`, W / 2, 290, '700 14px system-ui, sans-serif', '#cbd5e1');
    if (s.won && fi + 1 < FIELDS.length) button(g, 70, 316, W - 140, 48, S.next, '#16a34a', () => startField(fi + 1));
    else button(g, 70, 316, W - 140, 48, S.again, '#16a34a', () => startField(fi));
    button(g, 70, 376, W - 140, 42, S.map, '#334155', openMap);
  };

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    hits = [];
    if (screen === 'menu') renderMenu(g);
    else if (screen === 'map') renderMap(g);
    else if (screen === 'end') renderEnd(g);
    else renderBoard(g);
  };

  const loop = createLoop(update, render);

  const begin = (state: MinesState) => {
    s = state;
    press = null;
    ripple = null;
    endT = -1;
    shake = 0;
    flagMode = false;
    cursor = Math.floor(s.rows / 2) * s.cols + Math.floor(s.cols / 2);
    ctx.onScore(0);
    status();
  };
  const startClassic = () => {
    lastMode = 'classic';
    screen = 'classic';
    begin(createMinesState(rng, toDifficulty(ctx.variant())));
  };
  const startField = (i: number) => {
    lastMode = 'field';
    screen = 'field';
    fi = i;
    begin(createMinesState(rng, 'normal', fieldSetup(i)));
  };
  const openMap = () => {
    lastMode = 'field';
    screen = 'map';
    mfocus = unlocked();
    status();
  };

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    showMFocus = false;
    if (!restored) {
      restored = true;
      const saved = readJSON<{ stars?: number[] } | null>(KEY, null);
      if (saved && Array.isArray(saved.stars)) saved.stars.forEach((v, i) => i < FIELDS.length && (stars[i] = Math.max(0, Math.min(3, v | 0))));
    }
    if (ctx.daily) {
      // The daily field: the same mines for everyone today.
      screen = 'daily';
      begin(createMinesState(dailyRng(ctx.daily, 'mines'), 'normal', dailySetup()));
      // Everyone starts from the same opening: the day picks the first cell.
      const first = Math.floor(s.rng() * s.cols * s.rows);
      reveal(s, first);
      ripple = null;
    } else if (lastMode === 'classic') startClassic();
    else if (lastMode === 'field') openMap();
    else {
      screen = 'menu';
      mfocus = 0;
      ctx.onScore(0);
      status();
    }
    render();
  };
  reset();

  if (import.meta.env.DEV) {
    // Dev-only hook for scripts and tests; stripped from production builds.
    Object.assign(window, { __minesState: () => s, __minesTour: () => ({ stars, startField, startClassic }) });
  }

  const cellAt = (x: number, y: number) => {
    const { cell, bx, by } = geom();
    const c = Math.floor((x - bx) / cell);
    const r = Math.floor((y - by) / cell);
    return c >= 0 && c < s.cols && r >= 0 && r < s.rows ? r * s.cols + c : -1;
  };

  return {
    start: () => loop.start(),
    pause() {
      press = null;
      loop.stop();
    },
    resume: () => loop.start(),
    reset,
    resize: render,
    handleInput(action: InputAction) {
      if (!loop.running) return;
      if (!playing()) {
        if (action.type === 'pointer') {
          if (action.phase !== 'down') return;
          showMFocus = false;
          for (let i = hits.length - 1; i >= 0; i--) {
            const h = hits[i]!;
            if (action.x >= h.x && action.x <= h.x + h.w && action.y >= h.y && action.y <= h.y + h.h) {
              if (!h.off) h.on();
              return;
            }
          }
        } else if (action.type === 'direction' && action.pressed) {
          showMFocus = true;
          const k = Math.max(1, hits.length);
          mfocus = (mfocus + (action.dir === 'up' || action.dir === 'left' ? k - 1 : 1)) % k;
        } else if (action.type === 'primary') {
          showMFocus = true;
          const h = hits[Math.min(Math.max(0, mfocus), hits.length - 1)];
          if (h && !h.off) h.on();
        }
        return;
      }
      if (endT >= 0 || s.won || s.lost) return;
      if (action.type === 'pointer') {
        const { x, y } = action;
        if (action.phase === 'down') {
          keyboard = false;
          if (y >= MODE.y && y <= MODE.y + MODE.h) {
            flagMode = x > W / 2;
            beep(ctx.settings.sound, 500, 20, 'square');
            return;
          }
          const i = cellAt(x, y);
          if (i >= 0) press = { i, t: 0, done: false, x, y };
          return;
        }
        if (!press) return;
        if (action.phase === 'move') {
          if (Math.hypot(x - press.x, y - press.y) > 14) press = null;
          return;
        }
        const p = press;
        press = null;
        if (p.done) return;
        if (flagMode && !s.open[p.i]) doFlag(p.i);
        else doReveal(p.i);
        return;
      }
      if (action.type === 'direction') {
        if (!action.pressed) return;
        keyboard = true;
        const c = cursor % s.cols;
        const r = Math.floor(cursor / s.cols);
        const d = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[action.dir];
        cursor = ((r + d[1]! + s.rows) % s.rows) * s.cols + ((c + d[0]! + s.cols) % s.cols);
        return;
      }
      if (action.type === 'primary') {
        if (!keyboard) {
          keyboard = true;
          return;
        }
        doReveal(cursor);
        return;
      }
      if (action.type === 'digit' && action.value === 0) {
        keyboard = true;
        doFlag(cursor);
      }
    },
    dispose: () => loop.stop(),
  };
}
