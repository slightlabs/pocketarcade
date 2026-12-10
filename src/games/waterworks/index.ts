import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { palette, prepareContext, roundRectPath } from '../shared/canvas';
import { beep, haptic } from '../shared/sound';
import { pickStrings } from '../shared/i18n';
import { createRng } from '../shared/math';
import { drawButton, hit, type Btn } from '../shared/ui';
import type { Difficulty } from '../shared/difficulty';
import { DAILY, DOWN, LEFT, LEVEL_COUNT, RIGHT, UP, generate, generateBoard, levelAt, levelStars, points, rotate, solved, turnsBetween, wet, type Board } from './logic';
import { readJSON, writeJSON } from '../../storage/safeStorage';
import { dailyRng } from '../shared/daily';
import { STRINGS } from './strings';

export const W = 360;
export const H = 540;
const GY = 66;
const SPAN = 328;
const HINT_BTN: Btn = { x: W / 2 - 70, y: H - 64, w: 140, h: 46 };
const KEY = 'waterworks:packs';
type Screen = 'menu' | 'quick' | 'map' | 'level' | 'cleared' | 'daily';
const PACK_COL = ['#0ea5e9', '#14b8a6', '#6366f1'];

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
  let screen: Screen = 'menu';
  let lastMode: 'quick' | 'level' | null = null;
  let li = 0;
  const stars: number[] = Array.from({ length: LEVEL_COUNT }, () => 0);
  let restored = false;
  let hits: { x: number; y: number; w: number; h: number; on: () => void; off?: boolean }[] = [];
  let mfocus = 0;
  let showMFocus = false;
  let clock = 0;
  const totalStars = () => stars.reduce((a, c) => a + c, 0);
  const unlocked = () => {
    const i = stars.findIndex((v) => v === 0);
    return i < 0 ? LEVEL_COUNT - 1 : i;
  };
  const playing = () => screen === 'quick' || screen === 'level' || screen === 'daily';
  const openCount = () => b.n * b.n - b.holes.filter(Boolean).length;

  const status = () => ctx.onStatus?.(screen === 'quick' ? S.status(level) : screen === 'daily' ? S.dailyStatus : S.packStatus(totalStars()));
  const cs = () => SPAN / b.n;
  const gx = () => (W - SPAN) / 2;

  const finish = () => {
    water = wet(b.n, tiles, b.source);
    if (!done && solved(b.n, tiles, b.source, b.holes)) {
      done = true;
      doneT = 0;
      if (screen === 'level') {
        stars[li] = Math.max(stars[li]!, levelStars(turns, b.par, hints));
        writeJSON(KEY, { stars });
        status();
      } else {
        score = screen === 'daily' ? points('normal', turns, b.par, hints) : points(level, turns, b.par, hints);
        ctx.onScore(score);
      }
      beep(ctx.settings.sound, 988, 300, 'triangle', 0.045);
      haptic(ctx.settings.vibration, [20, 40, 20, 40, 40]);
    }
  };

  const turn = (i: number) => {
    if (done || locked[i] || b.holes[i]) return;
    tiles[i] = rotate(tiles[i]!);
    if (!ctx.settings.reducedMotion) spin[i] = (spin[i] ?? 0) - 1;
    turns++;
    const before = water.size;
    finish();
    beep(ctx.settings.sound, water.size > before ? 560 : 340, 25, 'triangle', 0.03);
  };

  const hint = () => {
    if (done) return;
    const wrong = tiles.flatMap((m, i) => (!locked[i] && !b.holes[i] && turnsBetween(m, b.solution[i]!) > 0 ? [i] : []));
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
    clock += dt;
    const k = Math.min(1, dt * 16);
    for (let i = 0; i < spin.length; i++) if (spin[i]) spin[i] = Math.abs(spin[i]!) < 0.01 ? 0 : spin[i]! * (1 - k);
    if (done && screen === 'level') {
      doneT += dt;
      if (doneT > 1.3) {
        screen = 'cleared';
        mfocus = 0;
      }
    } else if (done && playing()) {
      doneT += dt;
      if (doneT > 1.6) {
        loop.stop();
        render();
        ctx.onShareText?.(screen === 'daily' ? S.shareDaily(ctx.daily ?? '', turns, b.par, hints) : S.share(level, turns, b.par, hints));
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
    if (b.holes[i]) {
      // A gap: a little patch of grass and a stone.
      g.fillStyle = '#14532d';
      g.beginPath();
      g.roundRect(cx - s / 2 + 1.5, cy - s / 2 + 1.5, s - 3, s - 3, s * 0.14);
      g.fill();
      g.fillStyle = '#64748b';
      g.beginPath();
      g.ellipse(cx + s * 0.08, cy + s * 0.06, s * 0.18, s * 0.12, 0, 0, Math.PI * 2);
      g.fill();
      return;
    }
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

  const renderBoard = (g: CanvasRenderingContext2D) => {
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
    g.fillText(S.flow(water.size, openCount()), W - 16, 24);
    if (screen !== 'quick') {
      g.textAlign = 'center';
      g.fillStyle = '#7dd3fc';
      g.font = '700 12px system-ui, sans-serif';
      g.fillText(screen === 'daily' ? S.dailyTitle : S.levelPar(li + 1, b.par), W / 2, 24);
    }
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
  };

  const label = (g: CanvasRenderingContext2D, t: string, x: number, y: number, font: string, col: string, align: CanvasTextAlign = 'center') => {
    g.font = font;
    g.fillStyle = col;
    g.textAlign = align;
    g.textBaseline = 'middle';
    g.fillText(t, x, y);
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
  const renderMenu = (g: CanvasRenderingContext2D) => {
    g.fillStyle = palette.bg;
    g.fillRect(0, 0, W, H);
    // A pipe that fills and drains.
    const fill = ctx.settings.reducedMotion ? 1 : (Math.sin(clock * 1.4) + 1) / 2;
    g.lineCap = 'round';
    for (const [col, k] of [['#334155', 1], ['#38bdf8', fill]] as const) {
      g.strokeStyle = col;
      g.lineWidth = 18;
      g.beginPath();
      g.moveTo(60, 120);
      g.lineTo(60 + 120 * Math.min(1, k * 3), 120);
      if (k > 1 / 3) g.lineTo(180, 120 + 60 * Math.min(1, (k - 1 / 3) * 3));
      if (k > 2 / 3) g.lineTo(180 + 120 * Math.min(1, (k - 2 / 3) * 3), 180);
      g.stroke();
    }
    g.lineCap = 'butt';
    label(g, S.title, W / 2, 240, '900 32px Georgia, serif', '#e0f2fe');
    button(g, 50, 276, W - 100, 56, S.packs(totalStars(), LEVEL_COUNT * 3), '#0284c7', openMap);
    label(g, S.packsHint, W / 2, 346, '600 12px system-ui, sans-serif', '#bae6fd');
    button(g, 50, 370, W - 100, 52, S.quick, '#334155', startQuick);
    label(g, S.quickHint, W / 2, 436, '600 12px system-ui, sans-serif', '#cbd5e1');
  };
  const renderMap = (g: CanvasRenderingContext2D) => {
    g.fillStyle = palette.bg;
    g.fillRect(0, 0, W, H);
    label(g, S.packsTitle, W / 2, 26, '900 22px Georgia, serif', '#e0f2fe');
    label(g, `★ ${totalStars()} / ${LEVEL_COUNT * 3}`, W / 2, 50, '800 13px system-ui, sans-serif', '#fde047');
    const top = unlocked();
    for (let p = 0; p < 3; p++) {
      const y0 = 66 + p * 144;
      label(g, S.packNames[p]!, 20, y0 + 8, '800 12px system-ui, sans-serif', PACK_COL[p]!, 'left');
      for (let k = 0; k < 10; k++) {
        const i = p * 10 + k;
        const x = 20 + (k % 5) * 66;
        const y = y0 + 18 + Math.floor(k / 5) * 62;
        const can = i <= top;
        g.fillStyle = can ? PACK_COL[p]! : 'rgba(255,255,255,0.06)';
        roundRectPath(g, x, y, 58, 54, 10);
        g.fill();
        if (showMFocus && hits.length === mfocus) {
          g.strokeStyle = palette.amber;
          g.lineWidth = 3;
          g.stroke();
        }
        if (can) {
          label(g, String(i + 1), x + 29, y + 20, '900 16px system-ui, sans-serif', '#fff');
          label(g, '★'.repeat(stars[i]!) || '·', x + 29, y + 40, '900 11px system-ui, sans-serif', '#fde047');
        } else label(g, '🔒', x + 29, y + 27, '14px system-ui, sans-serif', '#fff');
        hits.push({ x, y, w: 58, h: 54, off: !can, on: () => startLevel(i) });
      }
    }
    button(g, 120, H - 38, W - 240, 30, S.back, '#334155', () => {
      screen = 'menu';
      mfocus = 0;
    });
  };
  const renderCleared = (g: CanvasRenderingContext2D) => {
    renderBoard(g);
    hits = [];
    g.fillStyle = 'rgba(8,15,35,0.86)';
    g.fillRect(0, 140, W, 260);
    label(g, S.cleared, W / 2, 174, '900 26px Georgia, serif', '#e0f2fe');
    const n = levelStars(turns, b.par, hints);
    for (let k = 0; k < 3; k++) label(g, '★', W / 2 + (k - 1) * 46, 216, '900 38px system-ui, sans-serif', k < n ? '#fde047' : 'rgba(255,255,255,0.2)');
    label(g, `${S.turns(turns)} · par ${b.par}${hints ? ` · ${S.hint} ×${hints}` : ''}`, W / 2, 252, '700 13px system-ui, sans-serif', '#cbd5e1');
    if (li + 1 < LEVEL_COUNT) button(g, 70, 276, W - 140, 46, S.next, '#16a34a', () => startLevel(li + 1));
    else button(g, 70, 276, W - 140, 46, S.again, '#16a34a', () => startLevel(li));
    button(g, 70, 334, W - 140, 40, S.map, '#334155', openMap);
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

  const begin = (board: Board) => {
    b = board;
    tiles = [...b.tiles];
    spin = tiles.map(() => 0);
    locked = tiles.map(() => false);
    water = wet(b.n, tiles, b.source);
    cursor = b.source;
    turns = 0;
    hints = 0;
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
  const startLevel = (i: number) => {
    lastMode = 'level';
    screen = 'level';
    li = i;
    const L = levelAt(i);
    begin(generateBoard(L.n, L.gaps, createRng(L.seed)));
  };
  const openMap = () => {
    lastMode = 'level';
    screen = 'map';
    mfocus = unlocked();
    status();
  };

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    showCursor = false;
    showMFocus = false;
    if (!restored) {
      restored = true;
      const saved = readJSON<{ stars?: number[] } | null>(KEY, null);
      if (saved && Array.isArray(saved.stars)) saved.stars.forEach((v, i) => i < LEVEL_COUNT && (stars[i] = Math.max(0, Math.min(3, v | 0))));
    }
    if (ctx.daily) {
      // The daily board: the same for everyone today.
      screen = 'daily';
      begin(generateBoard(DAILY.n, DAILY.gaps, dailyRng(ctx.daily, 'waterworks')));
    } else if (lastMode === 'quick') startQuick();
    else if (lastMode === 'level') openMap();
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
    Object.assign(window, { __waterworks: () => ({ b, tiles, stars, startLevel, startQuick, solve: () => b.solution.forEach((m, i) => (tiles[i] = m)) }) });
  }

  return {
    start: () => loop.start(),
    pause: () => loop.stop(),
    resume: () => loop.start(),
    reset,
    resize: render,
    handleInput(a: InputAction) {
      if (!loop.running) return;
      if (!playing()) {
        if (a.type === 'pointer') {
          if (a.phase !== 'down') return;
          showMFocus = false;
          for (let i = hits.length - 1; i >= 0; i--) {
            const h = hits[i]!;
            if (a.x >= h.x && a.x <= h.x + h.w && a.y >= h.y && a.y <= h.y + h.h) {
              if (!h.off) h.on();
              return;
            }
          }
        } else if (a.type === 'direction' && a.pressed) {
          showMFocus = true;
          const k = Math.max(1, hits.length);
          mfocus = (mfocus + (a.dir === 'up' || a.dir === 'left' ? k - 1 : 1)) % k;
        } else if (a.type === 'primary') {
          showMFocus = true;
          const h = hits[Math.min(Math.max(0, mfocus), hits.length - 1)];
          if (h && !h.off) h.on();
        }
        return;
      }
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
