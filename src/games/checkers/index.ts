import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { palette, prepareContext, roundRectPath } from '../shared/canvas';
import { beep, haptic } from '../shared/sound';
import { pickStrings } from '../shared/i18n';
import { createRng } from '../shared/math';
import { toOpponent } from '../shared/opponent';
import { DRAW_POINTS, N, applyMove, bestMove, isKing, legalMoves, newBoard, pieces, sideOf, winPoints, type Board, type Move, type Piece, type Side } from './logic';
import { STRINGS } from './strings';

export const W = 360;
export const H = 500;
const CELL = 42;
const BX = (W - N * CELL) / 2;
const BY = 76;
const STEP_TIME = 0.16;

const center = (i: number) => ({ x: BX + (i % N) * CELL + CELL / 2, y: BY + Math.floor(i / N) * CELL + CELL / 2 });

function drawPiece(g: CanvasRenderingContext2D, x: number, y: number, p: Piece, r = CELL * 0.38) {
  const red = sideOf(p) === 1;
  g.fillStyle = 'rgba(0,0,0,0.35)';
  g.beginPath();
  g.arc(x, y + 3, r, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = red ? '#dc2626' : '#f1f5f9';
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = red ? '#7f1d1d' : '#64748b';
  g.lineWidth = 2;
  g.stroke();
  g.beginPath();
  g.arc(x, y, r * 0.66, 0, Math.PI * 2);
  g.stroke();
  if (isKing(p)) {
    g.fillStyle = red ? '#fde68a' : '#b45309';
    g.font = `800 ${Math.round(r * 1.1)}px system-ui, sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('♛', x, y + 1);
    g.textBaseline = 'alphabetic';
  }
}

export default function createCheckers(ctx: GameContext): Game {
  let S = pickStrings(STRINGS, ctx.locale());
  const rng = createRng();
  let opp = toOpponent(ctx.variant());
  let b: Board = newBoard();
  let moves: Move[] = legalMoves(b);
  /** Chosen piece and the squares picked so far along its path. */
  let picked: { from: number; path: number[] } | null = null;
  let cursor = 5 * N + 0;
  let keyboard = false;
  /** A move being shown, hop by hop. */
  let anim: { move: Move; piece: Piece; t: number } | null = null;
  let think = -1;
  let msg = '';
  let msgT = 0;
  let endT = -1;
  let score = 0;

  const human = (s: Side) => !opp.vsCpu || s === 1;
  const status = () => ctx.onStatus?.(opp.vsCpu ? S.vsCpu : S.versus);

  const commit = (m: Move) => {
    const piece = b.cells[m.from]!;
    anim = { move: m, piece, t: ctx.settings.reducedMotion ? STEP_TIME * m.path.length : 0 };
    picked = null;
  };

  const finish = () => {
    const m = anim!.move;
    anim = null;
    applyMove(b, m);
    moves = legalMoves(b);
    if (m.captured.length) {
      beep(ctx.settings.sound, 520, 70, 'square', 0.04);
      haptic(ctx.settings.vibration, 18);
    } else beep(ctx.settings.sound, 330, 40, 'triangle', 0.04);
    if (b.winner || b.draw) {
      if (opp.vsCpu) {
        score = b.winner === 1 ? winPoints(b, 1, opp.level) : b.draw ? DRAW_POINTS : 0;
        msg = b.winner === 1 ? S.youWin : b.winner === 2 ? S.cpuWins : S.draw;
      } else msg = b.winner ? S.sideWins(b.winner) : S.draw;
      msgT = 99;
      ctx.onScore(score);
      beep(ctx.settings.sound, b.winner === 2 && opp.vsCpu ? 180 : 988, 280, b.winner === 2 && opp.vsCpu ? 'sawtooth' : 'triangle', 0.045);
      endT = 0;
      return;
    }
    if (!human(b.turn)) think = 0;
    else if (moves[0]?.captured.length) {
      msg = S.mustJump;
      msgT = 1.6;
    }
  };

  const options = () => (picked ? moves.filter((m) => m.from === picked!.from && picked!.path.every((x, k) => m.path[k] === x)) : []);

  /** Tap a square: pick a piece, or the next square along its path. */
  const tapSquare = (i: number) => {
    if (!ready()) return;
    const mine = moves.filter((m) => m.from === i);
    if (mine.length) {
      picked = picked?.from === i ? null : { from: i, path: [] };
      beep(ctx.settings.sound, 480, 20, 'square', 0.02);
      return;
    }
    if (!picked) {
      if (sideOf(b.cells[i]!) === b.turn && moves.length) {
        msg = moves[0]!.captured.length ? S.mustJump : S.cantMove;
        msgT = 1.4;
      }
      return;
    }
    const next = options().filter((m) => m.path[picked!.path.length] === i);
    if (!next.length) {
      picked = null;
      return;
    }
    picked.path.push(i);
    const done = next.find((m) => m.path.length === picked!.path.length);
    if (done && next.length === 1) commit(done);
    else if (done && next.every((m) => m.path.length === picked!.path.length)) commit(done);
    else beep(ctx.settings.sound, 520, 25, 'square', 0.025);
  };

  const update = (dt: number) => {
    if (msgT > 0) msgT -= dt;
    if (anim) {
      anim.t += dt;
      if (anim.t >= STEP_TIME * anim.move.path.length) finish();
      return;
    }
    if (think >= 0) {
      think += dt;
      if (think > 0.5) {
        think = -1;
        const m = bestMove(b, opp.level, rng);
        if (m) commit(m);
      }
    }
    if (endT >= 0) {
      endT += dt;
      if (endT > 2.2) {
        endT = -1;
        loop.stop();
        render();
        ctx.onShareText?.(opp.vsCpu ? S.share(score, b.winner === 1) : `${S.title}: ${msg}`);
        ctx.onGameOver(score);
      }
    }
  };

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    g.fillStyle = palette.bg;
    g.fillRect(0, 0, W, H);

    // Piece counts.
    g.textBaseline = 'middle';
    for (const side of [1, 2] as Side[]) {
      const { men, kings } = pieces(b.cells, side);
      const x = side === 1 ? BX + 16 : W - BX - 16;
      drawPiece(g, x, 26, side as Piece, 12);
      g.fillStyle = palette.text;
      g.font = '800 18px ui-monospace, Menlo, monospace';
      g.textAlign = side === 1 ? 'left' : 'right';
      g.fillText(`${men + kings}${kings ? ` (${kings}♛)` : ''}`, side === 1 ? x + 20 : x - 20, 27);
      if (b.turn === side && !b.winner && !b.draw) {
        g.fillStyle = palette.amber;
        g.fillRect(x - 13, 46, 26, 3);
      }
    }
    g.textAlign = 'center';
    g.font = '700 14px system-ui, sans-serif';
    g.fillStyle = msgT > 0 ? palette.amber : palette.muted;
    const turn = think >= 0 || (opp.vsCpu && b.turn === 2) ? S.thinking : opp.vsCpu ? S.yourTurn : S.sideTurn(b.turn);
    g.fillText(msgT > 0 ? msg : b.winner || b.draw ? '' : turn, W / 2, 27);
    g.textBaseline = 'alphabetic';

    // Board.
    roundRectPath(g, BX - 6, BY - 6, N * CELL + 12, N * CELL + 12, 8);
    g.fillStyle = '#5b3a1e';
    g.fill();
    for (let i = 0; i < N * N; i++) {
      const r = Math.floor(i / N);
      const c = i % N;
      g.fillStyle = (r + c) % 2 ? '#8b5a2b' : '#ead7b0';
      g.fillRect(BX + c * CELL, BY + r * CELL, CELL, CELL);
    }
    // Last move trail.
    if (b.last && !anim) {
      g.fillStyle = 'rgba(251,191,36,0.28)';
      for (const i of [b.last.from, ...b.last.path]) g.fillRect(BX + (i % N) * CELL, BY + Math.floor(i / N) * CELL, CELL, CELL);
    }
    const myTurn = ready();
    // Pieces that can move.
    const movable = myTurn ? new Set(moves.map((m) => m.from)) : new Set<number>();
    const hidden = new Set<number>(anim ? [anim.move.from] : []);
    for (let i = 0; i < N * N; i++) {
      const p = b.cells[i]!;
      if (!p || hidden.has(i)) continue;
      const { x, y } = center(i);
      if (anim && anim.move.captured.includes(i)) {
        // Captured pieces fade as they are jumped.
        const hop = anim.move.captured.indexOf(i);
        g.globalAlpha = Math.max(0, Math.min(1, 1 - (anim.t / STEP_TIME - hop)));
      }
      drawPiece(g, x, y, p);
      g.globalAlpha = 1;
      if (movable.has(i) && !picked) {
        g.strokeStyle = palette.cyan;
        g.lineWidth = 2;
        g.beginPath();
        g.arc(x, y, CELL * 0.45, 0, Math.PI * 2);
        g.stroke();
      }
    }
    if (picked) {
      const { x, y } = center(picked.path.length ? picked.path[picked.path.length - 1]! : picked.from);
      g.strokeStyle = palette.amber;
      g.lineWidth = 3;
      g.beginPath();
      g.arc(x, y, CELL * 0.46, 0, Math.PI * 2);
      g.stroke();
      if (picked.path.length) drawPiece(g, x, y, b.cells[picked.from]!, CELL * 0.3);
      // Where it can go next.
      for (const m of options()) {
        const nxt = m.path[picked.path.length];
        if (nxt === undefined) continue;
        const c = center(nxt);
        g.fillStyle = 'rgba(45,212,191,0.55)';
        g.beginPath();
        g.arc(c.x, c.y, CELL * 0.16, 0, Math.PI * 2);
        g.fill();
      }
    }
    if (anim) {
      const k = Math.min(anim.move.path.length - 1e-6, anim.t / STEP_TIME);
      const hop = Math.floor(k);
      const f = k - hop;
      const a = center(hop === 0 ? anim.move.from : anim.move.path[hop - 1]!);
      const z = center(anim.move.path[hop]!);
      drawPiece(g, a.x + (z.x - a.x) * f, a.y + (z.y - a.y) * f - Math.sin(f * Math.PI) * (anim.move.captured.length ? 10 : 3), anim.piece);
    }
    if (keyboard && !b.winner && !b.draw) {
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
    moves = legalMoves(b);
    picked = null;
    anim = null;
    think = -1;
    msgT = 0;
    endT = -1;
    score = 0;
    cursor = 5 * N;
    ctx.onScore(0);
    status();
    render();
  };
  reset();

  if (import.meta.env.DEV) {
    (window as unknown as { __checkers?: () => Board }).__checkers = () => b;
  }

  function ready() {
    return !b.winner && !b.draw && !anim && think < 0 && endT < 0 && human(b.turn);
  }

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
        tapSquare(cursor);
      } else if (a.type === 'direction' && a.pressed) {
        keyboard = true;
        const d = { up: [-1, 0], down: [1, 0], left: [0, -1], right: [0, 1] }[a.dir];
        cursor = ((Math.floor(cursor / N) + d[0]! + N) % N) * N + (((cursor % N) + d[1]! + N) % N);
      } else if (a.type === 'primary') {
        if (keyboard) tapSquare(cursor);
        keyboard = true;
      } else if (a.type === 'digit' && a.value === 0) picked = null;
    },
    dispose: () => loop.stop(),
  };
}
