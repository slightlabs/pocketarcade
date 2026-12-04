import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { palette, prepareContext, roundRectPath } from '../shared/canvas';
import { createRng } from '../shared/math';
import { beep, haptic } from '../shared/sound';
import { dailyLabel, dailySeed, parseDay } from '../shared/daily';
import {
  boardFor,
  cloneBoard,
  DAILY_SPECS,
  gardenPoints,
  generateGarden,
  solved,
  swipe,
  type Board,
  type Dir,
  type Garden,
  type Slide,
} from './logic';
import { pickStrings } from '../shared/i18n';
import { STRINGS } from './strings';

export const W = 360;
export const H = 500;
const BOARD = { x: 12, y: 52, size: 336 };
const BTN = { y: BOARD.y + BOARD.size + 16, h: 46 };
const UNDO = { x: 12, w: 160 };
const RESET = { x: W - 12 - 160, w: 160 };

/** Seed colours, each with its own shape so colour is never the only cue. */
const SEED = [
  { fill: '#fb7185', name: 'rose' },
  { fill: '#fbbf24', name: 'sun' },
  { fill: '#60a5fa', name: 'sky' },
];

function shape(g: CanvasRenderingContext2D, kind: number, x: number, y: number, r: number) {
  g.beginPath();
  if (kind === 0) g.arc(x, y, r, 0, Math.PI * 2);
  else if (kind === 1) {
    g.moveTo(x, y - r * 1.15);
    g.lineTo(x + r * 1.05, y);
    g.lineTo(x, y + r * 1.15);
    g.lineTo(x - r * 1.05, y);
    g.closePath();
  } else {
    g.moveTo(x, y - r * 1.15);
    g.lineTo(x + r * 1.1, y + r * 0.8);
    g.lineTo(x - r * 1.1, y + r * 0.8);
    g.closePath();
  }
}

export default function createDriftGarden(ctx: GameContext): Game {
  const S = pickStrings(STRINGS, ctx.locale());
  const date = (ctx.daily && parseDay(ctx.daily)) || new Date();
  const seed = dailySeed(date);
  const gardens: Garden[] = [];
  const gardenAt = (i: number) => (gardens[i] ??= generateGarden(DAILY_SPECS[i]!, createRng(seed * 31 + i)));

  let slot = 0;
  let board: Board = boardFor(gardenAt(0));
  let history: Board[] = [];
  let swipes = 0;
  let results: { swipes: number; par: number; points: number }[] = [];
  /** Current slide animation. */
  let anim: { slides: Slide[]; t: number; dur: number } | null = null;
  /** Bloom animation per planted seed id (seconds since planting). */
  let blooms = new Map<number, number>();
  let banner = -1;
  let endT = -1;
  let dragUsed = false;
  let pointerDown: { x: number; y: number } | null = null;

  const total = () => results.reduce((a, r) => a + r.points, 0);
  const garden = () => gardenAt(slot);
  const status = () => ctx.onStatus?.(S.status(slot + 1, DAILY_SPECS.length, swipes, garden().par));

  const cell = () => BOARD.size / board.size;
  const center = (i: number) => {
    const s = cell();
    return { x: BOARD.x + ((i % board.size) + 0.5) * s, y: BOARD.y + (Math.floor(i / board.size) + 0.5) * s };
  };

  const shareCard = () => {
    const marks = results.map((r) => (r.swipes <= r.par ? '🌼' : '🌿')).join('');
    return [`PocketArcade Drift Garden · ${dailyLabel(date)}`, `${marks}  ${total()}/${DAILY_SPECS.length * 100}`].join('\n');
  };

  const update = (dt: number) => {
    if (anim) {
      anim.t += dt;
      if (anim.t >= anim.dur) {
        const landed = anim.slides.filter((s) => s.planted);
        anim = null;
        for (const s of landed) blooms.set(s.id, 0);
        if (landed.length) {
          beep(ctx.settings.sound, 660, 90, 'triangle');
          haptic(ctx.settings.vibration, 15);
        }
        if (solved(board)) finishGarden();
      }
    }
    for (const [id, t] of blooms) blooms.set(id, t + dt);
    if (banner >= 0) {
      banner += dt;
      if (banner > 1.6) {
        banner = -1;
        if (slot + 1 < DAILY_SPECS.length) loadGarden(slot + 1);
      }
    }
    if (endT >= 0) {
      endT += dt;
      if (endT > 1.8) {
        endT = -1;
        loop.stop();
        render();
        ctx.onGameOver(total());
      }
    }
  };

  const finishGarden = () => {
    const points = gardenPoints(swipes, garden().par);
    results.push({ swipes, par: garden().par, points });
    ctx.onScore(total());
    setTimeout(() => beep(ctx.settings.sound, 880, 200, 'triangle'), 120);
    banner = 0;
    if (slot + 1 >= DAILY_SPECS.length) {
      ctx.onShareText?.(shareCard());
      endT = 0;
    }
  };

  const loadGarden = (i: number) => {
    slot = i;
    board = boardFor(gardenAt(i));
    history = [];
    swipes = 0;
    anim = null;
    blooms = new Map();
    status();
  };

  const doSwipe = (dir: Dir) => {
    if (anim || banner >= 0 || endT >= 0 || solved(board)) return;
    const before = cloneBoard(board);
    const slides = swipe(board, dir);
    if (!slides.length) {
      beep(ctx.settings.sound, 160, 40, 'triangle');
      return;
    }
    history.push(before);
    swipes++;
    const far = Math.max(...slides.map((s) => Math.abs((s.to % board.size) - (s.from % board.size)) + Math.abs(Math.floor(s.to / board.size) - Math.floor(s.from / board.size))));
    anim = { slides, t: 0, dur: Math.min(0.32, 0.08 + far * 0.045) };
    if (ctx.settings.reducedMotion) anim.dur = 0.01;
    beep(ctx.settings.sound, 420, 30, 'sine');
    status();
  };

  const undo = () => {
    if (anim || banner >= 0 || !history.length) return;
    board = history.pop()!;
    swipes--;
    for (const id of [...blooms.keys()]) if (!board.seeds[id]!.planted) blooms.delete(id);
    beep(ctx.settings.sound, 300, 40, 'triangle');
    status();
  };

  const restartGarden = () => {
    if (anim || banner >= 0 || !history.length) return;
    loadGarden(slot);
    beep(ctx.settings.sound, 260, 60, 'triangle');
  };

  const button = (g: CanvasRenderingContext2D, x: number, w: number, label: string, on: boolean) => {
    g.fillStyle = on ? '#1f3d2b' : '#132a1e';
    roundRectPath(g, x, BTN.y, w, BTN.h, 12);
    g.fill();
    g.strokeStyle = on ? '#4ade80' : 'rgba(74,222,128,0.25)';
    g.lineWidth = 1.5;
    roundRectPath(g, x, BTN.y, w, BTN.h, 12);
    g.stroke();
    g.fillStyle = on ? palette.text : palette.muted;
    g.font = '700 15px system-ui, sans-serif';
    g.textAlign = 'center';
    g.fillText(label, x + w / 2, BTN.y + 29);
  };

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    g.fillStyle = palette.bg;
    g.fillRect(0, 0, W, H);
    g.textBaseline = 'alphabetic';
    const s = cell();
    const n = board.size;
    const gd = garden();

    // Header.
    g.textAlign = 'left';
    g.fillStyle = palette.text;
    g.font = '800 17px system-ui, sans-serif';
    g.fillText(S.garden(slot + 1, DAILY_SPECS.length), 12, 32);
    g.textAlign = 'right';
    g.font = '700 14px system-ui, sans-serif';
    g.fillStyle = swipes > gd.par ? '#fca5a5' : '#86efac';
    g.fillText(S.swipes(swipes), W - 92, 32);
    g.fillStyle = palette.muted;
    g.fillText(`Par ${gd.par}`, W - 12, 32);

    // Soil.
    g.fillStyle = '#0f2a1b';
    roundRectPath(g, BOARD.x - 4, BOARD.y - 4, BOARD.size + 8, BOARD.size + 8, 16);
    g.fill();
    for (let i = 0; i < n * n; i++) {
      const x = BOARD.x + (i % n) * s;
      const y = BOARD.y + Math.floor(i / n) * s;
      g.fillStyle = ((i % n) + Math.floor(i / n)) % 2 ? '#173a26' : '#1a422b';
      roundRectPath(g, x + 2, y + 2, s - 4, s - 4, s * 0.18);
      g.fill();
    }

    // Rocks.
    for (const i of gd.rocks) {
      const c = center(i);
      g.fillStyle = '#64748b';
      g.beginPath();
      g.ellipse(c.x, c.y + s * 0.04, s * 0.36, s * 0.3, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#94a3b8';
      g.beginPath();
      g.ellipse(c.x - s * 0.08, c.y - s * 0.06, s * 0.16, s * 0.1, -0.4, 0, Math.PI * 2);
      g.fill();
    }

    // Empty pots, showing the shape and colour they want.
    for (const p of gd.pots) {
      if (!board.pots.has(p.cell)) continue;
      const c = center(p.cell);
      g.fillStyle = '#9a4a2c';
      g.beginPath();
      g.moveTo(c.x - s * 0.34, c.y - s * 0.22);
      g.lineTo(c.x + s * 0.34, c.y - s * 0.22);
      g.lineTo(c.x + s * 0.24, c.y + s * 0.34);
      g.lineTo(c.x - s * 0.24, c.y + s * 0.34);
      g.closePath();
      g.fill();
      g.fillStyle = '#c2643f';
      roundRectPath(g, c.x - s * 0.38, c.y - s * 0.32, s * 0.76, s * 0.14, 3);
      g.fill();
      g.strokeStyle = SEED[p.color]!.fill;
      g.lineWidth = Math.max(2, s * 0.05);
      shape(g, p.color, c.x, c.y + s * 0.07, s * 0.13);
      g.stroke();
    }

    // Seeds, sliding if animating; planted ones bloom.
    const sliding = new Map(anim?.slides.map((sl) => [sl.id, sl]) ?? []);
    const k = anim ? 1 - (1 - Math.min(1, anim.t / anim.dur)) ** 2 : 1;
    for (const sd of board.seeds) {
      const sl = sliding.get(sd.id);
      let { x, y } = center(sd.cell);
      if (sl) {
        const a = center(sl.from);
        const b = center(sl.to);
        x = a.x + (b.x - a.x) * k;
        y = a.y + (b.y - a.y) * k;
      }
      const col = SEED[sd.color]!.fill;
      const bt = blooms.get(sd.id);
      if (sd.planted && bt !== undefined) {
        // A flower: stem, petals, centre. Grows in over 0.4s.
        const grow = ctx.settings.reducedMotion ? 1 : Math.min(1, bt / 0.4);
        const pop = 1 + Math.sin(Math.min(1, bt / 0.4) * Math.PI) * 0.15;
        const r = s * 0.13 * grow * pop;
        g.strokeStyle = '#4ade80';
        g.lineWidth = Math.max(2, s * 0.05);
        g.beginPath();
        g.moveTo(x, y + s * 0.3);
        g.lineTo(x, y - s * 0.02);
        g.stroke();
        g.fillStyle = col;
        for (let p = 0; p < 5; p++) {
          const ang = (p / 5) * Math.PI * 2 - Math.PI / 2;
          g.beginPath();
          g.arc(x + Math.cos(ang) * r, y - s * 0.12 + Math.sin(ang) * r, r * 0.75, 0, Math.PI * 2);
          g.fill();
        }
        g.fillStyle = '#fef3c7';
        shape(g, sd.color, x, y - s * 0.12, r * 0.55);
        g.fill();
      } else if (!sd.planted || sl) {
        // A loose seed with a tiny sprout.
        g.fillStyle = 'rgba(0,0,0,0.25)';
        g.beginPath();
        g.ellipse(x, y + s * 0.26, s * 0.22, s * 0.07, 0, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = col;
        shape(g, sd.color, x, y + s * 0.02, s * 0.22);
        g.fill();
        g.fillStyle = '#4ade80';
        g.beginPath();
        g.ellipse(x + s * 0.07, y - s * 0.24, s * 0.08, s * 0.04, -0.6, 0, Math.PI * 2);
        g.fill();
      }
    }

    // Buttons and progress.
    const live = history.length > 0 && !anim && banner < 0 && endT < 0;
    button(g, UNDO.x, UNDO.w, S.undo, live);
    button(g, RESET.x, RESET.w, S.restart, live);
    g.textAlign = 'center';
    g.font = '600 13px system-ui, sans-serif';
    g.fillStyle = palette.muted;
    const marks = DAILY_SPECS.map((_, i) => (results[i] ? (results[i]!.swipes <= results[i]!.par ? '✿' : '❀') : i === slot ? '◉' : '○')).join('  ');
    g.fillText(
      slot === 0 && swipes === 0 ? S.intro : S.progress(marks, total()),
      W / 2,
      BTN.y + BTN.h + 28,
    );

    if (banner >= 0) {
      const r = results[results.length - 1]!;
      g.fillStyle = 'rgba(2,12,6,0.84)';
      roundRectPath(g, 40, BOARD.y + BOARD.size / 2 - 60, W - 80, 120, 16);
      g.fill();
      g.fillStyle = r.swipes <= r.par ? palette.amber : '#86efac';
      g.font = '800 24px system-ui, sans-serif';
      g.fillText(r.swipes <= r.par ? S.bloom : S.planted, W / 2, BOARD.y + BOARD.size / 2 - 18);
      g.fillStyle = palette.text;
      g.font = '600 15px system-ui, sans-serif';
      g.fillText(S.result(r.swipes, r.par, r.points), W / 2, BOARD.y + BOARD.size / 2 + 12);
      if (slot + 1 < DAILY_SPECS.length) {
        g.fillStyle = palette.muted;
        g.font = '600 13px system-ui, sans-serif';
        g.fillText(S.next, W / 2, BOARD.y + BOARD.size / 2 + 38);
      }
    }
  };

  const loop = createLoop(update, render);

  const reset = () => {
    loop.stop();
    results = [];
    banner = -1;
    endT = -1;
    loadGarden(0);
    ctx.onScore(0);
    render();
  };
  reset();

  if (import.meta.env.DEV) {
    // Dev-only hook for scripts and tests; stripped from production builds.
    (window as unknown as { __driftState?: () => unknown }).__driftState = () => ({ slot, board, swipes, garden: garden(), results });
  }

  const inside = (x: number, y: number, b: { x: number; w: number }) => x >= b.x && x <= b.x + b.w && y >= BTN.y && y <= BTN.y + BTN.h;

  return {
    start: () => loop.start(),
    pause: () => loop.stop(),
    resume: () => loop.start(),
    reset,
    resize: render,
    handleInput(action: InputAction) {
      if (action.type === 'direction') {
        if (!action.pressed) return;
        // One swipe per drag: a long drag would otherwise chain several moves.
        if (pointerDown) {
          if (dragUsed) return;
          dragUsed = true;
        }
        doSwipe(action.dir);
        return;
      }
      if (action.type === 'pointer') {
        if (action.phase === 'down') {
          pointerDown = { x: action.x, y: action.y };
          dragUsed = false;
        } else if (action.phase === 'up') {
          const start = pointerDown;
          pointerDown = null;
          if (!start || dragUsed || Math.hypot(action.x - start.x, action.y - start.y) > 12) return;
          if (inside(action.x, action.y, UNDO)) undo();
          else if (inside(action.x, action.y, RESET)) restartGarden();
        }
        return;
      }
      if (action.type === 'digit' && action.value === 0) undo();
    },
    dispose: () => loop.stop(),
  };
}
