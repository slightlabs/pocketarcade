import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { clear, palette, prepareContext, roundRectPath } from '../shared/canvas';
import { createRng } from '../shared/math';
import { beep, haptic } from '../shared/sound';
import { toDifficulty } from '../shared/difficulty';
import { createTapper, text, wrapText } from '../shared/ui';
import { pickStrings } from '../shared/i18n';
import { PROGRESS_WORDS, recentAverage } from '../shared/progress';
import { STRINGS } from './strings';
import { CHARTS, CHART_LIVES, chartStars, chartWon, createChartRun, createRun, expected, LIVES, nextRound, tap, twistOf, type EchoRun } from './logic';
import { readJSON, writeJSON } from '../../storage/safeStorage';

const W = 400;
const H = 640;
const MONO = 'ui-monospace, Menlo, Consolas, monospace';
const GRID = { x: 30, y: 110, size: 340 };
const READY_S = 0.9;
const BACK_READY_S = 2;
const PASS_S = 1.1;

/** Notes for the cells, so the path can be heard as well as seen. */
const NOTE = (cell: number) => 330 * 2 ** ((cell % 12) / 12);

type Phase = 'ready' | 'show' | 'input' | 'pass' | 'slip';
type Screen = 'menu' | 'classic' | 'map' | 'chart' | 'cleared' | 'failed';
const KEY = 'echo-grid:charts';
const SKY_NAMES = 5;

export default function createEchoGrid(ctx: GameContext): Game {
  const rng = createRng();
  let S = pickStrings(STRINGS, ctx.locale());
  let run: EchoRun = createRun(rng, toDifficulty(ctx.variant()));
  let phase: Phase = 'ready';
  let t = 0;
  let lit = -1; // cell lit while showing, or the last tap
  let litT = 0;
  let litDecoy = false;
  let wrongCell = -1; // the cell that should have been tapped
  let badCell = -1; // the cell that was
  let tipIndex = 0;
  let cursor = -1;
  let gained = 0;
  const tapper = createTapper();
  let screen: Screen = 'menu';
  let lastMode: 'classic' | 'chart' | null = null;
  let ci = 0;
  const stars: number[] = CHARTS.map(() => 0);
  let restored = false;
  let hits: { x: number; y: number; w: number; h: number; on: () => void; off?: boolean }[] = [];
  let focus = 0;
  let showFocus = false;
  let clock = 0;
  /** Cells tapped right this round, for the constellation lines. */
  let trail: number[] = [];
  const totalStars = () => stars.reduce((a, b) => a + b, 0);
  const unlocked = () => {
    const i = stars.findIndex((v) => v === 0);
    return i < 0 ? CHARTS.length - 1 : i;
  };
  const playing = () => screen === 'classic' || screen === 'chart';

  const size = () => run.level.size;
  const cellSize = () => GRID.size / size();
  const status = () => ctx.onStatus?.(screen === 'classic' ? S.status(run.round + 1, run.length, run.lives) : S.chartStatus(totalStars()));

  const startRound = () => {
    phase = 'ready';
    t = twistOf(run) !== 'none' ? BACK_READY_S : READY_S;
    lit = -1;
    trail = [];
    wrongCell = -1;
    badCell = -1;
    status();
  };

  const finish = () => {
    loop.stop();
    render();
    ctx.onShareText?.(S.share(run.longest));
    if (ctx.onProgress) {
      const earlier = ctx.history?.() ?? [];
      const PW = pickStrings(PROGRESS_WORDS, ctx.locale());
      const stats = { longest: run.longest, rounds: run.round, backTried: run.backTried, backPassed: run.backPassed };
      ctx.onProgress(stats, [
        PW.compare(S.longest, run.longest, recentAverage(earlier.map((r) => r.stats.longest ?? 0))),
        run.backTried ? S.backLine(run.backPassed, run.backTried) : S.spanNote,
      ]);
    }
    ctx.onGameOver(run.score);
  };

  const tapCell = (cell: number) => {
    if (phase !== 'input' || run.over) return;
    const want = expected(run);
    const before = run.score;
    const res = tap(run, cell);
    lit = cell;
    litT = 0.25;
    if (res === 'ok' || res === 'round') trail.push(cell);
    if (res === 'ok') beep(ctx.settings.sound, NOTE(cell), 90, 'triangle');
    else if (res === 'round') {
      gained = run.score - before;
      if (screen === 'classic') ctx.onScore(run.score);
      if (chartWon(run)) {
        stars[ci] = Math.max(stars[ci]!, chartStars(run.slips));
        writeJSON(KEY, { stars });
        for (let k = 0; k < 5; k++) setTimeout(() => beep(ctx.settings.sound, 523 * 2 ** (k / 5), 150, 'triangle'), k * 100);
        phase = 'pass';
        t = 99;
        setTimeout(() => {
          if (screen === 'chart') {
            screen = 'cleared';
            focus = 0;
            status();
          }
        }, 900);
        return;
      }
      beep(ctx.settings.sound, 990, 160, 'triangle');
      phase = 'pass';
      t = PASS_S;
    } else {
      wrongCell = want;
      badCell = cell;
      litT = 0;
      beep(ctx.settings.sound, 160, 220, 'square');
      haptic(ctx.settings.vibration, 40);
      status();
      if (res === 'over') {
        phase = 'slip';
        if (screen === 'chart') {
          t = 99;
          setTimeout(() => {
            if (screen === 'chart') {
              screen = 'failed';
              focus = 0;
            }
          }, 1400);
        } else finish();
        return;
      }
      phase = 'slip';
      t = 1.8;
      tipIndex = (tipIndex + 1) % S.tips.length;
    }
  };

  const update = (dt: number) => {
    clock += dt;
    if (!playing()) return;
    if (litT > 0) litT -= dt;
    t -= dt;
    if (phase === 'ready' && t <= 0) {
      phase = 'show';
      t = 0;
    }
    if (phase === 'show') {
      // Each step: lit for most of the step, then a short gap.
      const step = run.level.step;
      const k = Math.floor(-t / step);
      if (k >= run.show.length) {
        phase = 'input';
        lit = -1;
        return;
      }
      const inStep = -t - k * step;
      const { cell, decoy } = run.show[k]!;
      const on = inStep < step * 0.75;
      if (on && (lit !== cell || litDecoy !== decoy)) beep(ctx.settings.sound, decoy ? 140 : NOTE(cell), step * 600, decoy ? 'square' : 'sine', decoy ? 0.02 : undefined);
      lit = on ? cell : -1;
      litDecoy = on && decoy;
    } else if (phase === 'pass' && t <= 0) {
      nextRound(run, rng, true);
      startRound();
    } else if (phase === 'slip' && t <= 0 && !run.over) {
      nextRound(run, rng, false);
      startRound();
    }
  };

  const sky = (g: CanvasRenderingContext2D, hue: number) => {
    const bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, `hsl(${hue},55%,9%)`);
    bg.addColorStop(1, `hsl(${hue + 30},45%,16%)`);
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);
    for (let k = 0; k < 60; k++) {
      const tw = ctx.settings.reducedMotion ? 0.6 : 0.4 + 0.4 * Math.sin(clock * 1.5 + k * 1.7);
      g.fillStyle = `rgba(255,255,255,${tw * 0.7})`;
      g.fillRect((k * 131) % W, (k * 89 + 7) % H, k % 4 ? 1.2 : 2, k % 4 ? 1.2 : 2);
    }
  };
  const star = (g: CanvasRenderingContext2D, x: number, y: number, r: number, col: string) => {
    g.fillStyle = col;
    g.beginPath();
    for (let k = 0; k < 10; k++) {
      const a = -Math.PI / 2 + (k * Math.PI) / 5;
      const rr = k % 2 ? r * 0.45 : r;
      g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    g.closePath();
    g.fill();
  };
  const button = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, label: string, col: string, on: () => void) => {
    g.fillStyle = col;
    roundRectPath(g, x, y, w, h, 14);
    g.fill();
    if (showFocus && hits.length === focus) {
      g.strokeStyle = palette.amber;
      g.lineWidth = 3;
      g.stroke();
    }
    text(g, label, x + w / 2, y + h / 2 + 1, '800 18px system-ui, sans-serif', '#fff');
    hits.push({ x, y, w, h, on });
  };

  const renderBoard = (g: CanvasRenderingContext2D) => {
    sky(g, screen === 'chart' ? 215 + Math.floor(ci / 3) * 16 : 225);
    text(g, screen === 'chart' ? S.chart(ci + 1) : S.round(run.round + 1), 30, 30, `700 16px ${MONO}`, palette.text, 'left');
    text(g, screen === 'chart' ? S.toward(run.length, CHARTS[ci]!.target) : S.length(run.length), W / 2 + 20, 30, `600 14px ${MONO}`, palette.muted);
    const lives = screen === 'chart' ? CHART_LIVES : LIVES;
    for (let i = 0; i < lives; i++) {
      g.fillStyle = i < run.lives ? palette.red : '#2a3757';
      g.beginPath();
      g.arc(W - 30 - i * 22, 30, 7, 0, Math.PI * 2);
      g.fill();
    }
    const tw = twistOf(run);
    const ready = { none: S.ready, back: S.backwardsReady, mirror: S.mirrorReady, decoy: S.decoyReady }[tw];
    const turn = tw === 'back' ? S.yourTurnBack : tw === 'mirror' ? S.yourTurnMirror : S.yourTurn;
    const msg =
      phase === 'ready' ? ready : phase === 'show' ? (tw === 'decoy' ? S.watchDecoy : S.watch) : phase === 'input' ? turn(run.done, run.path.length) : phase === 'pass' ? S.passed(gained) : S.slip;
    const color = phase === 'pass' ? '#4ade80' : phase === 'slip' ? palette.red : tw !== 'none' ? palette.amber : palette.text;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = '700 17px system-ui, sans-serif';
    g.fillStyle = color;
    wrapText(g, msg, W / 2, 72, 340, 22);

    const cs = cellSize();
    const centre = (c: number) => ({ x: GRID.x + (c % size()) * cs + cs / 2, y: GRID.y + Math.floor(c / size()) * cs + cs / 2 });
    // Mirror rounds: a dashed line down the middle.
    if (tw === 'mirror') {
      g.strokeStyle = 'rgba(251,191,36,0.5)';
      g.setLineDash([6, 6]);
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(GRID.x + GRID.size / 2, GRID.y - 6);
      g.lineTo(GRID.x + GRID.size / 2, GRID.y + GRID.size + 6);
      g.stroke();
      g.setLineDash([]);
    }
    for (let c = 0; c < size() * size(); c++) {
      const x = GRID.x + (c % size()) * cs;
      const y = GRID.y + Math.floor(c / size()) * cs;
      const isLit = c === lit && (phase === 'show' || litT > 0);
      const isDecoy = isLit && phase === 'show' && litDecoy;
      const isWrong = phase === 'slip' && c === wrongCell;
      const isBad = phase === 'slip' && c === badCell;
      g.fillStyle = isWrong ? '#14532d' : isBad ? '#4c1d1d' : isDecoy ? '#7f1d1d' : isLit ? (phase === 'show' ? '#155e75' : '#134e4a') : 'rgba(30,41,82,0.85)';
      roundRectPath(g, x + 5, y + 5, cs - 10, cs - 10, 14);
      g.fill();
      if (isLit) {
        // A soft glow, faked with wide translucent strokes.
        for (const [w, a] of [[14, 0.12], [7, 0.25]] as const) {
          g.strokeStyle = isDecoy ? `rgba(248,113,113,${a})` : `rgba(103,232,249,${a})`;
          g.lineWidth = w;
          g.stroke();
        }
      }
      if (isWrong || isBad) {
        g.strokeStyle = isWrong ? '#4ade80' : palette.red;
        g.lineWidth = 4;
        g.stroke();
      }
      const p = centre(c);
      star(g, p.x, p.y, isLit ? cs * 0.26 : cs * 0.1, isDecoy ? '#f87171' : isLit ? '#ecfeff' : 'rgba(203,213,225,0.35)');
      if (c === cursor) {
        g.strokeStyle = palette.amber;
        g.lineWidth = 3;
        roundRectPath(g, x + 1, y + 1, cs - 2, cs - 2, 16);
        g.stroke();
      }
    }
    // Constellation lines through the stars you've tapped.
    if (trail.length > 1) {
      g.strokeStyle = 'rgba(253,224,71,0.75)';
      g.lineWidth = 2.5;
      g.beginPath();
      trail.forEach((c, k) => {
        const p = centre(c);
        if (k) g.lineTo(p.x, p.y);
        else g.moveTo(p.x, p.y);
      });
      g.stroke();
    }
    for (const c of trail) {
      const p = centre(c);
      star(g, p.x, p.y, cs * 0.16, '#fde047');
    }
    const n = run.path.length;
    const dot = Math.min(16, 300 / n);
    for (let i = 0; i < n; i++) {
      g.fillStyle = phase === 'input' && i < run.done ? palette.cyan : '#2a3757';
      g.beginPath();
      g.arc(W / 2 - ((n - 1) * dot) / 2 + i * dot, GRID.y + GRID.size + 24, Math.min(5, dot / 3), 0, Math.PI * 2);
      g.fill();
    }
    if (phase === 'slip') {
      g.font = '500 14px system-ui, sans-serif';
      g.fillStyle = palette.muted;
      wrapText(g, S.tips[tipIndex]!, W / 2, GRID.y + GRID.size + 60, 330, 19);
    }
  };

  const renderMenu = (g: CanvasRenderingContext2D) => {
    sky(g, 230);
    // A little constellation.
    const pts = [[120, 120], [170, 90], [220, 130], [270, 100], [300, 160]] as const;
    g.strokeStyle = 'rgba(253,224,71,0.6)';
    g.lineWidth = 2;
    g.beginPath();
    pts.forEach(([x, y], k) => (k ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.stroke();
    pts.forEach(([x, y], k) => star(g, x, y, 9 + (ctx.settings.reducedMotion ? 0 : Math.sin(clock * 2 + k) * 2), '#fde047'));
    text(g, S.title, W / 2, 230, '900 34px Georgia, serif', '#fef3c7');
    button(g, 60, 280, W - 120, 60, S.charts(totalStars(), CHARTS.length * 3), '#7c3aed', openMap);
    text(g, S.chartsHint, W / 2, 358, '600 13px system-ui, sans-serif', '#ddd6fe');
    button(g, 60, 390, W - 120, 56, S.classic, '#2563eb', startClassic);
    text(g, S.classicHint, W / 2, 464, '600 13px system-ui, sans-serif', '#bfdbfe');
  };

  const renderMap = (g: CanvasRenderingContext2D) => {
    sky(g, 235);
    text(g, S.chartsTitle, W / 2, 32, '900 26px Georgia, serif', '#fef3c7');
    text(g, `★ ${totalStars()} / ${CHARTS.length * 3}`, W / 2, 60, '800 14px system-ui, sans-serif', '#fde047');
    const top = unlocked();
    for (let r = 0; r < SKY_NAMES; r++) {
      text(g, S.skies[r]!, 22, 86 + r * 104, '800 13px system-ui, sans-serif', '#c4b5fd', 'left');
      for (let c = 0; c < 3; c++) {
        const i = r * 3 + c;
        const x = 22 + c * 122;
        const y = 96 + r * 104;
        const can = i <= top;
        g.fillStyle = can ? 'rgba(76,29,149,0.75)' : 'rgba(255,255,255,0.06)';
        roundRectPath(g, x, y, 110, 82, 14);
        g.fill();
        if (showFocus && hits.length === focus) {
          g.strokeStyle = palette.amber;
          g.lineWidth = 3;
          g.stroke();
        }
        if (can) {
          const ch = CHARTS[i]!;
          text(g, String(i + 1), x + 16, y + 18, '900 15px system-ui, sans-serif', '#fef3c7');
          text(g, `${ch.size}×${ch.size} · ${ch.target}`, x + 72, y + 18, '700 11px system-ui, sans-serif', '#ddd6fe');
          text(g, S.twists[ch.twist], x + 55, y + 42, '700 12px system-ui, sans-serif', '#fcd34d');
          for (let k = 0; k < 3; k++) star(g, x + 37 + k * 18, y + 65, 7, k < stars[i]! ? '#fde047' : 'rgba(255,255,255,0.18)');
        } else text(g, '🔒', x + 55, y + 42, '20px system-ui, sans-serif', '#fff');
        hits.push({ x, y, w: 110, h: 82, off: !can, on: () => startChart(i) });
      }
    }
    button(g, 140, H - 42, W - 280, 32, S.back, '#334155', () => {
      screen = 'menu';
      focus = 0;
    });
  };

  const renderEnd = (g: CanvasRenderingContext2D, won: boolean) => {
    renderBoard(g);
    g.fillStyle = 'rgba(8,12,32,0.88)';
    g.fillRect(0, 170, W, 280);
    text(g, won ? S.cleared : S.failed, W / 2, 206, '900 28px Georgia, serif', won ? '#fef3c7' : '#fca5a5');
    if (won) for (let k = 0; k < 3; k++) star(g, W / 2 + (k - 1) * 52, 256, 20, k < chartStars(run.slips) ? '#fde047' : 'rgba(255,255,255,0.18)');
    else text(g, S.reached(run.longest, CHARTS[ci]!.target), W / 2, 256, '700 15px system-ui, sans-serif', '#e2e8f0');
    if (won && ci + 1 < CHARTS.length) button(g, 80, 300, W - 160, 50, S.next, '#16a34a', () => startChart(ci + 1));
    else button(g, 80, 300, W - 160, 50, S.again, '#16a34a', () => startChart(ci));
    button(g, 80, 362, W - 160, 42, S.map, '#334155', openMap);
  };

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    clear(g, W, H);
    hits = [];
    if (screen === 'menu') renderMenu(g);
    else if (screen === 'map') renderMap(g);
    else if (screen === 'cleared') renderEnd(g, true);
    else if (screen === 'failed') renderEnd(g, false);
    else renderBoard(g);
    g.textBaseline = 'alphabetic';
  };

  const loop = createLoop(update, render);

  const startClassic = () => {
    lastMode = 'classic';
    screen = 'classic';
    run = createRun(rng, toDifficulty(ctx.variant()));
    cursor = -1;
    tipIndex = 0;
    startRound();
    ctx.onScore(0);
  };
  const startChart = (i: number) => {
    lastMode = 'chart';
    screen = 'chart';
    ci = i;
    run = createChartRun(rng, i);
    cursor = -1;
    startRound();
    ctx.onScore(0);
  };
  const openMap = () => {
    lastMode = 'chart';
    screen = 'map';
    focus = unlocked();
    status();
  };

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    tapper.cancel();
    showFocus = false;
    if (!restored) {
      restored = true;
      const saved = readJSON<{ stars?: number[] } | null>(KEY, null);
      if (saved && Array.isArray(saved.stars)) saved.stars.forEach((v, i) => i < CHARTS.length && (stars[i] = Math.max(0, Math.min(3, v | 0))));
    }
    // Play again goes straight back to the mode you were playing.
    if (lastMode === 'classic') startClassic();
    else if (lastMode === 'chart') openMap();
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
    Object.assign(window, { __echo: () => ({ run, phase, screen, stars, startChart, startClassic, expected: run.over ? -1 : expected(run) }) });
  }

  return {
    start: () => loop.start(),
    pause: () => {
      tapper.cancel();
      loop.stop();
    },
    resume: () => loop.start(),
    reset,
    resize: render,
    handleInput(a: InputAction) {
      if (!loop.running) return;
      if (!playing()) {
        if (a.type === 'pointer') {
          if (a.phase !== 'down') return;
          showFocus = false;
          for (let i = hits.length - 1; i >= 0; i--) {
            const h = hits[i]!;
            if (a.x >= h.x && a.x <= h.x + h.w && a.y >= h.y && a.y <= h.y + h.h) {
              if (!h.off) h.on();
              return;
            }
          }
        } else if (a.type === 'direction' && a.pressed) {
          showFocus = true;
          const n = Math.max(1, hits.length);
          focus = (focus + (a.dir === 'up' || a.dir === 'left' ? n - 1 : 1)) % n;
        } else if (a.type === 'primary') {
          showFocus = true;
          const h = hits[Math.min(Math.max(0, focus), hits.length - 1)];
          if (h && !h.off) h.on();
        }
        return;
      }
      if (run.over) return;
      if (a.type === 'pointer') {
        const p = tapper.handle(a);
        if (!p) return;
        cursor = -1;
        const cs = cellSize();
        const c = Math.floor((p.x - GRID.x) / cs);
        const r = Math.floor((p.y - GRID.y) / cs);
        if (c >= 0 && r >= 0 && c < size() && r < size()) tapCell(r * size() + c);
      } else if (a.type === 'direction' && a.pressed) {
        if (cursor < 0) cursor = 0;
        else {
          const s = size();
          const c = (cursor % s) + (a.dir === 'right' ? 1 : a.dir === 'left' ? -1 : 0);
          const r = Math.floor(cursor / s) + (a.dir === 'down' ? 1 : a.dir === 'up' ? -1 : 0);
          cursor = Math.min(s - 1, Math.max(0, r)) * s + Math.min(s - 1, Math.max(0, c));
        }
      } else if (a.type === 'primary') {
        if (cursor < 0) cursor = 0;
        else tapCell(cursor);
      }
    },
    dispose: () => loop.stop(),
  };
}
