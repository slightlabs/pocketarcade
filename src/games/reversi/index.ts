import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { palette, prepareContext, roundRectPath } from '../shared/canvas';
import { beep, haptic } from '../shared/sound';
import { pickStrings } from '../shared/i18n';
import { createRng } from '../shared/math';
import { toOpponent } from '../shared/opponent';
import { DRAW_POINTS, N, bestMove, count, legalMoves, newBoard, play, winPoints, winner, type Board, type Side } from './logic';
import { STRINGS } from './strings';

export const W = 360;
export const H = 500;
const CELL = 42;
const BX = (W - N * CELL) / 2;
const BY = 76;
const FLIP_TIME = 0.28;

function drawDisc(g: CanvasRenderingContext2D, x: number, y: number, side: Side, r: number, squash = 1) {
  g.save();
  g.translate(x, y);
  g.scale(squash, 1);
  g.fillStyle = side === 1 ? '#111827' : '#f8fafc';
  g.beginPath();
  g.arc(0, 0, r, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = side === 1 ? '#7c8aa5' : '#94a3b8';
  g.lineWidth = 2;
  g.stroke();
  g.restore();
}

export default function createReversi(ctx: GameContext): Game {
  let S = pickStrings(STRINGS, ctx.locale());
  const rng = createRng();
  let opp = toOpponent(ctx.variant());
  let b: Board = newBoard();
  let cursor = 2 * N + 3;
  let keyboard = false;
  /** Discs turning over after the last move. */
  let flipping: { cells: number[]; t: number; to: Side } | null = null;
  let think = -1;
  let msg = '';
  let msgT = 0;
  let endT = -1;
  let score = 0;

  const human = (s: Side) => !opp.vsCpu || s === 1;
  const status = () => ctx.onStatus?.(opp.vsCpu ? S.vsCpu : S.versus);
  const say = (t: string, secs = 1.8) => {
    msg = t;
    msgT = secs;
  };

  const afterMove = () => {
    if (b.passed) say(S.passes(b.passed));
    if (b.over) {
      const w = winner(b);
      if (opp.vsCpu) {
        score = w === 1 ? winPoints(b, 1, opp.level) : w === 0 ? DRAW_POINTS : 0;
        say(w === 1 ? S.youWin : w === 2 ? S.cpuWins : S.draw, 99);
      } else say(w ? S.sideWins(w) : S.draw, 99);
      ctx.onScore(score);
      if (w === 1 || !opp.vsCpu) {
        beep(ctx.settings.sound, 988, 260, 'triangle');
        haptic(ctx.settings.vibration, [20, 40, 20, 40, 40]);
      } else beep(ctx.settings.sound, 180, 280, 'sawtooth', 0.04);
      endT = 0;
      return;
    }
    if (!human(b.turn)) think = 0;
  };

  const move = (i: number) => {
    if (b.over || flipping || endT >= 0) return false;
    const side = b.turn;
    const f = play(b, i);
    if (!f) {
      beep(ctx.settings.sound, 160, 80, 'sawtooth', 0.03);
      return false;
    }
    flipping = { cells: f, t: ctx.settings.reducedMotion ? FLIP_TIME : 0, to: side };
    beep(ctx.settings.sound, side === 1 ? 330 : 440, 50, 'triangle', 0.045);
    haptic(ctx.settings.vibration, 10);
    return true;
  };

  const update = (dt: number) => {
    if (msgT > 0) msgT -= dt;
    if (flipping) {
      flipping.t += dt;
      if (flipping.t >= FLIP_TIME) {
        flipping = null;
        afterMove();
      }
      return;
    }
    if (think >= 0) {
      think += dt;
      if (think > 0.5) {
        think = -1;
        move(bestMove(b, opp.level, rng));
      }
    }
    if (endT >= 0) {
      endT += dt;
      if (endT > 2.2) {
        endT = -1;
        loop.stop();
        render();
        const d = count(b.cells, 1);
        const l = count(b.cells, 2);
        ctx.onShareText?.(S.share(d, l, opp.vsCpu));
        ctx.onGameOver(score);
      }
    }
  };

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    g.fillStyle = palette.bg;
    g.fillRect(0, 0, W, H);

    // Counts.
    const dark = count(b.cells, 1);
    const light = count(b.cells, 2);
    g.textBaseline = 'middle';
    g.font = '800 20px ui-monospace, Menlo, monospace';
    for (const side of [1, 2] as Side[]) {
      const x = side === 1 ? BX + 18 : W - BX - 18;
      drawDisc(g, x, 26, side, 13);
      g.fillStyle = palette.text;
      g.textAlign = side === 1 ? 'left' : 'right';
      g.fillText(String(side === 1 ? dark : light), side === 1 ? x + 22 : x - 22, 27);
      if (b.turn === side && !b.over) {
        g.fillStyle = palette.amber;
        g.fillRect(side === 1 ? x - 14 : x - 14, 46, 28, 3);
      }
    }
    g.textAlign = 'center';
    g.font = '700 14px system-ui, sans-serif';
    g.fillStyle = msgT > 0 ? palette.amber : palette.muted;
    const turnText = think >= 0 ? S.thinking : opp.vsCpu ? (b.turn === 1 ? S.yourTurn : S.thinking) : S.sideTurn(b.turn);
    g.fillText(msgT > 0 ? msg : b.over ? '' : turnText, W / 2, 27);
    g.textBaseline = 'alphabetic';

    // Board.
    g.fillStyle = '#0f5132';
    roundRectPath(g, BX - 6, BY - 6, N * CELL + 12, N * CELL + 12, 10);
    g.fill();
    g.strokeStyle = 'rgba(0,0,0,0.35)';
    g.lineWidth = 1;
    for (let k = 0; k <= N; k++) {
      g.beginPath();
      g.moveTo(BX + k * CELL, BY);
      g.lineTo(BX + k * CELL, BY + N * CELL);
      g.moveTo(BX, BY + k * CELL);
      g.lineTo(BX + N * CELL, BY + k * CELL);
      g.stroke();
    }
    g.fillStyle = 'rgba(0,0,0,0.45)';
    for (const [r, c] of [
      [2, 2],
      [2, 6],
      [6, 2],
      [6, 6],
    ])
      g.fillRect(BX + c! * CELL - 2.5, BY + r! * CELL - 2.5, 5, 5);

    const hints = !b.over && !flipping && think < 0 && human(b.turn) ? new Set(legalMoves(b.cells, b.turn)) : new Set<number>();
    for (let i = 0; i < N * N; i++) {
      const x = BX + (i % N) * CELL + CELL / 2;
      const y = BY + Math.floor(i / N) * CELL + CELL / 2;
      const v = b.cells[i]!;
      if (v) {
        let side = v;
        let squash = 1;
        if (flipping?.cells.includes(i)) {
          const p = flipping.t / FLIP_TIME;
          squash = Math.abs(Math.cos(p * Math.PI));
          side = p < 0.5 ? (flipping.to === 1 ? 2 : 1) : flipping.to;
        }
        drawDisc(g, x, y, side, CELL * 0.4, Math.max(0.08, squash));
        if (i === b.last) {
          g.fillStyle = palette.red;
          g.beginPath();
          g.arc(x, y, 3.5, 0, Math.PI * 2);
          g.fill();
        }
      } else if (hints.has(i)) {
        g.strokeStyle = b.turn === 1 ? 'rgba(17,24,39,0.6)' : 'rgba(248,250,252,0.6)';
        g.lineWidth = 2;
        g.setLineDash([3, 3]);
        g.beginPath();
        g.arc(x, y, CELL * 0.18, 0, Math.PI * 2);
        g.stroke();
        g.setLineDash([]);
      }
    }
    if (keyboard && !b.over) {
      g.strokeStyle = palette.amber;
      g.lineWidth = 3;
      g.strokeRect(BX + (cursor % N) * CELL + 2, BY + Math.floor(cursor / N) * CELL + 2, CELL - 4, CELL - 4);
    }

    g.fillStyle = palette.muted;
    g.font = '13px system-ui, sans-serif';
    g.fillText(opp.vsCpu ? S.legend : S.legend2p, W / 2, BY + N * CELL + 34);
  };

  const loop = createLoop(update, render);

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    opp = toOpponent(ctx.variant());
    b = newBoard();
    flipping = null;
    think = -1;
    msgT = 0;
    endT = -1;
    score = 0;
    cursor = 2 * N + 3;
    ctx.onScore(0);
    status();
    render();
  };
  reset();

  if (import.meta.env.DEV) {
    (window as unknown as { __reversi?: () => Board }).__reversi = () => b;
  }

  const ready = () => !b.over && !flipping && think < 0 && endT < 0 && human(b.turn);

  return {
    start: () => loop.start(),
    pause: () => loop.stop(),
    resume: () => loop.start(),
    reset,
    resize: render,
    handleInput(a: InputAction) {
      if (a.type === 'pointer') {
        if (a.phase !== 'up') return;
        keyboard = false;
        const c = Math.floor((a.x - BX) / CELL);
        const r = Math.floor((a.y - BY) / CELL);
        if (c < 0 || c >= N || r < 0 || r >= N) return;
        cursor = r * N + c;
        if (ready()) move(cursor);
      } else if (a.type === 'direction' && a.pressed) {
        keyboard = true;
        const d = { up: [-1, 0], down: [1, 0], left: [0, -1], right: [0, 1] }[a.dir];
        const r = (Math.floor(cursor / N) + d[0]! + N) % N;
        const c = ((cursor % N) + d[1]! + N) % N;
        cursor = r * N + c;
      } else if (a.type === 'primary') {
        if (keyboard && ready()) move(cursor);
        keyboard = true;
      }
    },
    dispose: () => loop.stop(),
  };
}
