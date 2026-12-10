import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { prepareContext, roundRectPath } from '../shared/canvas';
import { createRng } from '../shared/math';
import { beep, haptic } from '../shared/sound';
import { toDifficulty } from '../shared/difficulty';
import { pickStrings } from '../shared/i18n';
import { readJSON, writeJSON } from '../../storage/safeStorage';
import { STRINGS } from './strings';
import { createSnakeState, createStageState, POINTS_PER_FOOD, queueDirection, STAGES, stageOf, starsFor, stepSnake, tickClocks, ticksPerSecond, type SnakeState, type Stage } from './logic';

export const COLS = 20;
export const ROWS = 20;
export const CELL = 24;
const W = COLS * CELL;
const H = ROWS * CELL;
const KEY = 'snake:journey';

type Screen = 'menu' | 'classic' | 'map' | 'stage' | 'cleared' | 'failed';
interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  col: string;
}

export default function createSnake(ctx: GameContext): Game {
  const rng = createRng();
  let S = pickStrings(STRINGS, ctx.locale());
  let difficulty = toDifficulty(ctx.variant());
  let screen: Screen = 'menu';
  let lastMode: 'classic' | 'journey' | null = null;
  let state: SnakeState = createSnakeState(COLS, ROWS, rng);
  let stage: Stage | null = null;
  let level = 0;
  const stars: number[] = Array(STAGES).fill(0);
  let clock = 0;
  let got = 0;
  let acc = 0;
  let time = 0;
  let sparks: Spark[] = [];
  let pops: { x: number; y: number; t: number; s: string }[] = [];
  let hits: { x: number; y: number; w: number; h: number; on: () => void; off?: boolean }[] = [];
  let focus = 0;
  let kb = false;
  let restored = false;
  const rm = () => ctx.settings.reducedMotion;
  const snd = () => ctx.settings.sound;
  const total = () => stars.reduce((a, b) => a + b, 0);
  const unlocked = () => {
    const i = stars.findIndex((s) => s === 0);
    return i < 0 ? STAGES - 1 : i;
  };

  const text = (g: CanvasRenderingContext2D, s: string, x: number, y: number, font: string, col: string, align: CanvasTextAlign = 'center', max?: number) => {
    g.font = font;
    g.fillStyle = col;
    g.textAlign = align;
    g.textBaseline = 'middle';
    g.fillText(s, x, y, max);
  };
  const button = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, label: string, col: string, on: () => void, off = false) => {
    g.globalAlpha = off ? 0.4 : 1;
    g.fillStyle = col;
    roundRectPath(g, x, y, w, h, 12);
    g.fill();
    if (kb && hits.length === focus) {
      g.strokeStyle = '#fef08a';
      g.lineWidth = 4;
      g.stroke();
    }
    text(g, label, x + w / 2, y + h / 2 + 1, '800 18px system-ui, sans-serif', '#fff', 'center', w - 10);
    g.globalAlpha = 1;
    hits.push({ x, y, w, h, on, off });
  };

  const burst = (cx: number, cy: number, col: string, n = 12) => {
    if (rm()) return;
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2 + rng();
      const sp = 60 + rng() * 90;
      sparks.push({ x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.5 + rng() * 0.3, col });
    }
  };

  // ------------------------------------------------------------ drawing
  const board = (g: CanvasRenderingContext2D) => {
    for (let y = 0; y < ROWS; y++)
      for (let x = 0; x < COLS; x++) {
        g.fillStyle = (x + y) % 2 ? '#4d9a3a' : '#57a843';
        g.fillRect(x * CELL, y * CELL, CELL, CELL);
      }
    // A few tufts and flowers, fixed per cell.
    for (let k = 0; k < 40; k++) {
      const x = (k * 97) % W;
      const y = (k * 61 + 13) % H;
      g.fillStyle = k % 5 ? 'rgba(30,80,20,0.35)' : k % 2 ? '#fde047' : '#f9a8d4';
      g.fillRect(x, y, k % 5 ? 2 : 3, k % 5 ? 5 : 3);
    }
    for (const c of state.walls) {
      const x = (c % COLS) * CELL;
      const y = Math.floor(c / COLS) * CELL;
      g.fillStyle = '#1f5f2b';
      roundRectPath(g, x + 1, y + 1, CELL - 2, CELL - 2, 6);
      g.fill();
      g.fillStyle = '#2f7d3a';
      g.beginPath();
      g.arc(x + 8, y + 9, 6, 0, Math.PI * 2);
      g.arc(x + 16, y + 10, 6, 0, Math.PI * 2);
      g.arc(x + 12, y + 16, 6, 0, Math.PI * 2);
      g.fill();
    }
    if (state.wrap) {
      g.strokeStyle = 'rgba(255,255,255,0.5)';
      g.lineWidth = 2;
      g.setLineDash([6, 8]);
      g.strokeRect(1, 1, W - 2, H - 2);
      g.setLineDash([]);
    }
  };
  const apple = (g: CanvasRenderingContext2D, cx: number, cy: number, kind: 'apple' | 'gold' | 'berry', life = 9) => {
    const bob = rm() ? 0 : Math.sin(time * 4 + cx) * 1.2;
    if (life < 2 && Math.floor(time * 8) % 2) return; // blink before vanishing
    g.fillStyle = 'rgba(0,0,0,0.2)';
    g.beginPath();
    g.ellipse(cx, cy + 9, 8, 3, 0, 0, Math.PI * 2);
    g.fill();
    if (kind === 'berry') {
      g.fillStyle = '#7e22ce';
      for (const [dx, dy] of [
        [-4, 2],
        [4, 2],
        [0, -3],
        [0, 6],
      ] as const) {
        g.beginPath();
        g.arc(cx + dx, cy + dy + bob, 4.5, 0, Math.PI * 2);
        g.fill();
      }
      g.fillStyle = 'rgba(255,255,255,0.5)';
      g.fillRect(cx - 1, cy - 5 + bob, 2, 2);
      return;
    }
    g.fillStyle = kind === 'gold' ? '#facc15' : '#dc2626';
    g.beginPath();
    g.arc(cx - 3, cy + 1 + bob, 7, 0, Math.PI * 2);
    g.arc(cx + 3, cy + 1 + bob, 7, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = 'rgba(255,255,255,0.45)';
    g.beginPath();
    g.ellipse(cx - 4, cy - 2 + bob, 2, 3, -0.4, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#78350f';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(cx, cy - 5 + bob);
    g.lineTo(cx + 1, cy - 9 + bob);
    g.stroke();
    g.fillStyle = '#22c55e';
    g.beginPath();
    g.ellipse(cx + 4, cy - 8 + bob, 4, 2, -0.5, 0, Math.PI * 2);
    g.fill();
    if (kind === 'gold' && !rm()) {
      const a = time * 3;
      g.fillStyle = '#fff';
      g.fillRect(cx + Math.cos(a) * 11 - 1, cy + Math.sin(a) * 11 - 1, 3, 3);
    }
  };
  const snake = (g: CanvasRenderingContext2D) => {
    const pts = state.snake.map((c) => ({ x: c.x * CELL + CELL / 2, y: c.y * CELL + CELL / 2 }));
    const n = pts.length;
    // Body: segments joined with round caps, darker towards the tail; split where the snake wraps an edge.
    g.lineCap = 'round';
    g.lineJoin = 'round';
    for (let i = n - 1; i > 0; i--) {
      const a = pts[i]!;
      const b = pts[i - 1]!;
      if (Math.abs(a.x - b.x) > CELL || Math.abs(a.y - b.y) > CELL) continue;
      const k = i / n;
      g.strokeStyle = `hsl(${150 - k * 20}, 70%, ${44 - k * 14}%)`;
      g.lineWidth = CELL - 4 - k * 6;
      g.beginPath();
      g.moveTo(a.x, a.y);
      g.lineTo(b.x, b.y);
      g.stroke();
      if (i % 2 === 0) {
        g.fillStyle = 'rgba(255,255,255,0.12)';
        g.beginPath();
        g.arc((a.x + b.x) / 2, (a.y + b.y) / 2, 3, 0, Math.PI * 2);
        g.fill();
      }
    }
    const h = pts[0]!;
    const d = state.dir;
    const fx = d === 'left' ? -1 : d === 'right' ? 1 : 0;
    const fy = d === 'up' ? -1 : d === 'down' ? 1 : 0;
    // Tongue flick.
    if (state.alive && !rm() && Math.floor(time * 3) % 3 === 0) {
      g.strokeStyle = '#ef4444';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(h.x + fx * 10, h.y + fy * 10);
      g.lineTo(h.x + fx * 16, h.y + fy * 16);
      g.lineTo(h.x + fx * 18 - fy * 3, h.y + fy * 18 + fx * 3);
      g.moveTo(h.x + fx * 16, h.y + fy * 16);
      g.lineTo(h.x + fx * 18 + fy * 3, h.y + fy * 18 - fx * 3);
      g.stroke();
    }
    g.fillStyle = state.alive ? '#22c55e' : '#94a3b8';
    g.beginPath();
    g.arc(h.x, h.y, CELL / 2 - 1, 0, Math.PI * 2);
    g.fill();
    for (const side of [-1, 1]) {
      const ex = h.x + fx * 4 + fy * side * 5;
      const ey = h.y + fy * 4 - fx * side * 5;
      g.fillStyle = '#fff';
      g.beginPath();
      g.arc(ex, ey, 4, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#0f172a';
      g.beginPath();
      g.arc(ex + fx * 1.5, ey + fy * 1.5, state.alive ? 2 : 1, 0, Math.PI * 2);
      g.fill();
    }
  };

  const hud = (g: CanvasRenderingContext2D) => {
    g.fillStyle = 'rgba(15,23,42,0.55)';
    roundRectPath(g, 6, 6, W - 12, 30, 10);
    g.fill();
    if (screen === 'classic') text(g, S.score(state.score), 16, 21, '800 15px system-ui, sans-serif', '#fff', 'left');
    else if (stage) {
      text(g, S.stage(level + 1), 16, 21, '800 15px system-ui, sans-serif', '#fff', 'left');
      text(g, `🍎 ${got}/${stage.target}`, W / 2, 21, '800 15px system-ui, sans-serif', '#fff');
      text(g, `⏱ ${Math.floor(clock)}s · ${S.par(stage.par)}`, W - 16, 21, '700 13px system-ui, sans-serif', clock <= stage.par ? '#bbf7d0' : '#fecaca', 'right');
    }
    if (state.combo > 1) text(g, `×${state.combo}`, screen === 'classic' ? W - 16 : W / 2 + 70, 21, '900 15px system-ui, sans-serif', '#fde047', 'right');
    if (state.slow > 0) text(g, S.slow, W / 2, 52, '800 13px system-ui, sans-serif', '#e9d5ff');
  };

  const renderPlay = (g: CanvasRenderingContext2D) => {
    board(g);
    apple(g, state.food.x * CELL + CELL / 2, state.food.y * CELL + CELL / 2, 'apple');
    if (state.bonus) apple(g, state.bonus.x * CELL + CELL / 2, state.bonus.y * CELL + CELL / 2, state.bonus.kind, state.bonus.life);
    snake(g);
    for (const s of sparks) {
      g.globalAlpha = Math.min(1, s.life * 2);
      g.fillStyle = s.col;
      g.fillRect(s.x - 2, s.y - 2, 4, 4);
    }
    g.globalAlpha = 1;
    for (const p of pops) text(g, p.s, p.x, p.y - (time - p.t) * 30, '900 15px system-ui, sans-serif', '#fff');
    hud(g);
  };

  const renderMenu = (g: CanvasRenderingContext2D) => {
    board(g);
    g.fillStyle = 'rgba(15,23,42,0.55)';
    g.fillRect(0, 0, W, H);
    // A snake curling across the title.
    const save = state;
    state = createSnakeState(COLS, ROWS, rng);
    state.snake = Array.from({ length: 12 }, (_, i) => ({ x: 3 + i, y: 5 + Math.round(Math.sin((i + (rm() ? 0 : time * 3)) * 0.7)) })).reverse();
    state.dir = 'right';
    snake(g);
    state = save;
    text(g, S.title, W / 2, 190, '900 46px Georgia, serif', '#fef08a');
    button(g, 90, 240, W - 180, 56, S.classic, '#16a34a', () => startClassic());
    text(g, S.classicHint, W / 2, 312, '600 13px system-ui, sans-serif', '#dcfce7');
    button(g, 90, 336, W - 180, 56, S.journey(total(), STAGES * 3), '#7c3aed', () => openMap());
    text(g, S.journeyHint, W / 2, 408, '600 13px system-ui, sans-serif', '#ede9fe');
  };

  const renderMap = (g: CanvasRenderingContext2D) => {
    g.fillStyle = '#14532d';
    g.fillRect(0, 0, W, H);
    text(g, S.journeyTitle, W / 2, 30, '900 26px Georgia, serif', '#fef08a');
    text(g, `★ ${total()} / ${STAGES * 3}`, W / 2, 58, '800 14px system-ui, sans-serif', '#fde047');
    const top = unlocked();
    for (let i = 0; i < STAGES; i++) {
      const x = 22 + (i % 5) * 89;
      const y = 80 + Math.floor(i / 5) * 86;
      const can = i <= top;
      g.fillStyle = can ? '#4d9a3a' : 'rgba(255,255,255,0.08)';
      roundRectPath(g, x, y, 80, 76, 10);
      g.fill();
      if (kb && hits.length === focus) {
        g.strokeStyle = '#fef08a';
        g.lineWidth = 3;
        g.stroke();
      }
      if (can) {
        // A tiny picture of the garden's walls.
        g.fillStyle = '#1f5f2b';
        for (const c of stageOf(i).walls) g.fillRect(x + 20 + (c % COLS) * 2, y + 6 + Math.floor(c / COLS) * 2, 2, 2);
        text(g, `${i + 1}`, x + 12, y + 14, '900 14px system-ui, sans-serif', '#fff');
        for (let k = 0; k < 3; k++) text(g, '★', x + 24 + k * 16, y + 62, '900 14px system-ui, sans-serif', k < stars[i]! ? '#fde047' : 'rgba(0,0,0,0.25)');
      } else text(g, '🔒', x + 40, y + 38, '18px system-ui, sans-serif', '#fff');
      hits.push({ x, y, w: 80, h: 76, off: !can, on: () => startStage(i) });
    }
    button(g, 140, H - 50, W - 280, 38, S.back, '#334155', () => {
      screen = 'menu';
      focus = 0;
    });
  };

  const renderOverlay = (g: CanvasRenderingContext2D) => {
    renderPlay(g);
    g.fillStyle = 'rgba(15,23,42,0.78)';
    g.fillRect(0, 120, W, 250);
    if (screen === 'cleared') {
      const st = starsFor(clock, stage!.par);
      text(g, S.cleared, W / 2, 156, '900 30px Georgia, serif', '#fef08a');
      for (let k = 0; k < 3; k++) text(g, '★', W / 2 + (k - 1) * 46, 200, '900 36px system-ui, sans-serif', k < st ? '#fde047' : 'rgba(255,255,255,0.2)');
      text(g, S.time(Math.floor(clock), stage!.par), W / 2, 236, '700 14px system-ui, sans-serif', '#e2e8f0');
      if (level + 1 < STAGES) button(g, 100, 256, W - 200, 46, S.next, '#16a34a', () => startStage(level + 1));
      else button(g, 100, 256, W - 200, 46, S.again, '#16a34a', () => startStage(level));
    } else {
      text(g, S.failed, W / 2, 160, '900 30px Georgia, serif', '#fecaca');
      text(g, `🍎 ${got}/${stage!.target}`, W / 2, 204, '800 16px system-ui, sans-serif', '#fff');
      button(g, 100, 236, W - 200, 46, S.again, '#2563eb', () => startStage(level));
    }
    button(g, 100, 312, W - 200, 40, S.map, '#334155', openMap);
  };

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    hits = [];
    if (screen === 'menu') renderMenu(g);
    else if (screen === 'map') renderMap(g);
    else if (screen === 'cleared' || screen === 'failed') renderOverlay(g);
    else renderPlay(g);
  };

  // ------------------------------------------------------------ flow
  const begin = () => {
    acc = 0;
    clock = 0;
    got = 0;
    sparks = [];
    pops = [];
    focus = -1;
    ctx.onScore(0);
  };
  const startClassic = () => {
    lastMode = 'classic';
    difficulty = toDifficulty(ctx.variant());
    state = createSnakeState(COLS, ROWS, rng, difficulty === 'easy');
    stage = null;
    screen = 'classic';
    ctx.onStatus?.('');
    begin();
  };
  const openMap = () => {
    lastMode = 'journey';
    screen = 'map';
    focus = unlocked();
    ctx.onStatus?.(S.status(total()));
  };
  const startStage = (i: number) => {
    level = i;
    stage = stageOf(i);
    state = createStageState(i, rng);
    screen = 'stage';
    begin();
  };

  const update = (dt: number) => {
    time += dt;
    for (const s of sparks) {
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 200 * dt;
      s.life -= dt;
    }
    sparks = sparks.filter((s) => s.life > 0);
    pops = pops.filter((p) => time - p.t < 0.9);
    if (screen !== 'classic' && screen !== 'stage') return;
    if (!state.alive) return;
    const journey = screen === 'stage';
    if (journey) clock += dt;
    tickClocks(state, dt, rng, true);
    acc += dt * (state.slow > 0 ? 0.55 : 1);
    const pace = journey ? stage!.speed : ticksPerSecond(state.eaten * POINTS_PER_FOOD, difficulty);
    const interval = 1 / pace;
    while (acc >= interval && state.alive) {
      acc -= interval;
      const before = state.score;
      const ev = stepSnake(state, rng);
      const h = state.snake[0]!;
      const hx = h.x * CELL + CELL / 2;
      const hy = h.y * CELL + CELL / 2;
      if (ev === 'ate' || ev === 'bonus') {
        ctx.onScore(state.score);
        const gain = state.score - before;
        if (gain) pops.push({ x: hx, y: hy - 8, t: time, s: `+${gain}` });
        burst(hx, hy, ev === 'bonus' ? '#fde047' : '#fca5a5');
        beep(snd(), ev === 'bonus' ? 990 : 520 + state.combo * 110, 60);
        haptic(ctx.settings.vibration, 10);
        if (ev === 'ate' && journey) {
          got++;
          if (got >= stage!.target) {
            const st = starsFor(clock, stage!.par);
            stars[level] = Math.max(stars[level]!, st);
            writeJSON(KEY, { stars });
            ctx.onStatus?.(S.status(total()));
            screen = 'cleared';
            focus = 0;
            for (let k = 0; k < 4; k++) beep(snd(), 523 * 2 ** (k / 4), 140, 'sine', 0.05);
            return;
          }
        }
      } else if (ev === 'died' || ev === 'won') {
        beep(snd(), ev === 'won' ? 880 : 110, 250, 'sawtooth');
        burst(hx, hy, '#f8fafc', 18);
        if (journey) {
          screen = 'failed';
          focus = 0;
          return;
        }
        loop.stop();
        render();
        ctx.onGameOver(state.score);
        return;
      }
    }
  };

  const loop = createLoop(update, render);

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    if (!restored) {
      restored = true;
      const saved = readJSON<{ stars?: number[] } | null>(KEY, null);
      if (saved && Array.isArray(saved.stars)) saved.stars.forEach((v, i) => i < STAGES && (stars[i] = Math.max(0, Math.min(3, v | 0))));
    }
    // Play again goes straight back to the mode you were playing.
    if (lastMode === 'classic') startClassic();
    else if (lastMode === 'journey') openMap();
    else {
      screen = 'menu';
      focus = 0;
      ctx.onScore(0);
      ctx.onStatus?.('');
    }
    render();
  };

  reset();
  if (import.meta.env.DEV) Object.assign(window, { __snake: () => ({ state, stars, startStage, startClassic, get screen() { return screen; } }) });

  return {
    start: () => loop.start(),
    pause: () => loop.stop(),
    resume: () => loop.start(),
    reset,
    resize: render,
    handleInput(action: InputAction) {
      if (!loop.running) return;
      const playing = (screen === 'classic' || screen === 'stage') && state.alive;
      if (action.type === 'pointer') {
        kb = false;
        if (action.phase !== 'down' || playing) return;
        for (let i = hits.length - 1; i >= 0; i--) {
          const h = hits[i]!;
          if (action.x >= h.x && action.x <= h.x + h.w && action.y >= h.y && action.y <= h.y + h.h) {
            if (!h.off) h.on();
            return;
          }
        }
        return;
      }
      if (playing) {
        if (action.type === 'direction' && action.pressed) queueDirection(state, action.dir);
        return;
      }
      kb = true;
      if (action.type === 'direction' && action.pressed) {
        const n = Math.max(1, hits.length);
        const step = screen === 'map' && (action.dir === 'up' || action.dir === 'down') ? 5 : 1;
        const back = action.dir === 'up' || action.dir === 'left';
        focus = (((focus + (back ? -step : step)) % n) + n) % n;
      } else if (action.type === 'primary') {
        const h = hits[Math.min(Math.max(0, focus), hits.length - 1)];
        if (h && !h.off) h.on();
      }
    },
    dispose: () => loop.stop(),
  };
}
