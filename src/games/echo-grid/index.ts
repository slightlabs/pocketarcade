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
import { createRun, expected, LIVES, nextRound, tap, type EchoRun } from './logic';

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

export default function createEchoGrid(ctx: GameContext): Game {
  const rng = createRng();
  let S = pickStrings(STRINGS, ctx.locale());
  let run: EchoRun = createRun(rng, toDifficulty(ctx.variant()));
  let phase: Phase = 'ready';
  let t = 0;
  let lit = -1; // cell lit while showing, or the last tap
  let litT = 0;
  let wrongCell = -1; // the cell that should have been tapped
  let badCell = -1; // the cell that was
  let tipIndex = 0;
  let cursor = -1;
  let gained = 0;
  const tapper = createTapper();

  const size = () => run.level.size;
  const cellSize = () => GRID.size / size();
  const status = () => ctx.onStatus?.(S.status(run.round + 1, run.length, run.lives));

  const startRound = () => {
    phase = 'ready';
    t = run.reversed ? BACK_READY_S : READY_S;
    lit = -1;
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
    if (res === 'ok') beep(ctx.settings.sound, NOTE(cell), 90, 'triangle');
    else if (res === 'round') {
      gained = run.score - before;
      ctx.onScore(run.score);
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
        finish();
        return;
      }
      phase = 'slip';
      t = 1.8;
      tipIndex = (tipIndex + 1) % S.tips.length;
    }
  };

  const update = (dt: number) => {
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
      if (k >= run.path.length) {
        phase = 'input';
        lit = -1;
        return;
      }
      const inStep = -t - k * step;
      const cell = run.path[k]!;
      const on = inStep < step * 0.75;
      if (on && lit !== cell) beep(ctx.settings.sound, NOTE(cell), step * 600, 'sine');
      lit = on ? cell : -1;
    } else if (phase === 'pass' && t <= 0) {
      nextRound(run, rng, true);
      startRound();
    } else if (phase === 'slip' && t <= 0 && !run.over) {
      nextRound(run, rng, false);
      startRound();
    }
  };

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    clear(g, W, H);
    text(g, S.round(run.round + 1), 30, 30, `700 16px ${MONO}`, palette.text, 'left');
    text(g, S.length(run.length), W / 2, 30, `600 14px ${MONO}`, palette.muted);
    for (let i = 0; i < LIVES; i++) {
      g.fillStyle = i < run.lives ? palette.red : '#2a3757';
      g.beginPath();
      g.arc(W - 40 - i * 24, 30, 8, 0, Math.PI * 2);
      g.fill();
    }

    // Message line.
    const msg =
      phase === 'ready'
        ? run.reversed
          ? S.backwardsReady
          : S.ready
        : phase === 'show'
          ? S.watch
          : phase === 'input'
            ? (run.reversed ? S.yourTurnBack : S.yourTurn)(run.done, run.path.length)
            : phase === 'pass'
              ? S.passed(gained)
              : S.slip;
    const color = phase === 'pass' ? '#4ade80' : phase === 'slip' ? palette.red : run.reversed ? palette.amber : palette.text;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = '700 17px system-ui, sans-serif';
    g.fillStyle = color;
    wrapText(g, msg, W / 2, 72, 340, 22);

    const cs = cellSize();
    for (let c = 0; c < size() * size(); c++) {
      const x = GRID.x + (c % size()) * cs;
      const y = GRID.y + Math.floor(c / size()) * cs;
      const isLit = c === lit && (phase === 'show' || litT > 0);
      const isWrong = phase === 'slip' && c === wrongCell;
      const isBad = phase === 'slip' && c === badCell;
      g.fillStyle = isWrong ? '#14532d' : isBad ? '#4c1d1d' : isLit ? (phase === 'show' ? palette.cyan : '#5eead4') : palette.panel;
      roundRectPath(g, x + 5, y + 5, cs - 10, cs - 10, 14);
      g.fill();
      if (isWrong || isBad) {
        g.strokeStyle = isWrong ? '#4ade80' : palette.red;
        g.lineWidth = 4;
        g.stroke();
      }
      if (c === cursor) {
        g.strokeStyle = palette.amber;
        g.lineWidth = 3;
        roundRectPath(g, x + 1, y + 1, cs - 2, cs - 2, 16);
        g.stroke();
      }
    }
    // Progress dots for the path.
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

  const loop = createLoop(update, render);

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    run = createRun(rng, toDifficulty(ctx.variant()));
    cursor = -1;
    tipIndex = 0;
    tapper.cancel();
    startRound();
    ctx.onScore(0);
    render();
  };
  reset();

  if (import.meta.env.DEV) {
    (window as unknown as { __echo?: () => unknown }).__echo = () => ({ run, phase, expected: run.over ? -1 : expected(run) });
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
