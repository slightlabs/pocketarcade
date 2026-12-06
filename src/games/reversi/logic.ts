/**
 * Reversi rules (the classic disc-flipping game, public domain).
 *
 * - 8×8 board, four discs in the middle to start; Dark moves first.
 * - A move must trap one or more of the opponent's discs in a straight line
 *   (any of eight directions) between the new disc and one of yours; all the
 *   trapped discs flip. If you can't move you pass; when neither side can,
 *   the game ends and the most discs wins.
 * - Points for beating the computer: 100 / 200 / 400 by level plus 10 for
 *   each disc you win by. A draw scores 50.
 */
import type { Difficulty } from '../shared/difficulty';

export const N = 8;
export type Side = 1 | 2;
export type Cell = 0 | Side;

export const WIN_POINTS: Record<Difficulty, number> = { easy: 100, normal: 200, hard: 400 };
export const MARGIN_POINTS = 10;
export const DRAW_POINTS = 50;
export const DEPTH: Record<Difficulty, number> = { easy: 1, normal: 2, hard: 4 };

export interface Board {
  cells: Cell[];
  turn: Side;
  over: boolean;
  /** The last move's square, or -1. */
  last: number;
  /** The side that just had to pass, or 0. */
  passed: Side | 0;
}

export const other = (s: Side): Side => (s === 1 ? 2 : 1);

export function newBoard(): Board {
  const cells = new Array<Cell>(N * N).fill(0);
  cells[3 * N + 3] = 2;
  cells[4 * N + 4] = 2;
  cells[3 * N + 4] = 1;
  cells[4 * N + 3] = 1;
  return { cells, turn: 1, over: false, last: -1, passed: 0 };
}

export const cloneBoard = (b: Board): Board => ({ ...b, cells: [...b.cells] });

const DIRS = [
  [-1, -1],
  [-1, 0],
  [-1, 1],
  [0, -1],
  [0, 1],
  [1, -1],
  [1, 0],
  [1, 1],
];

/** Discs a move at `i` by `side` would flip (empty if it isn't legal). */
export function flips(cells: Cell[], i: number, side: Side): number[] {
  if (cells[i] !== 0) return [];
  const r = Math.floor(i / N);
  const c = i % N;
  const out: number[] = [];
  for (const [dr, dc] of DIRS) {
    const run: number[] = [];
    let rr = r + dr!;
    let cc = c + dc!;
    while (rr >= 0 && rr < N && cc >= 0 && cc < N && cells[rr * N + cc] === other(side)) {
      run.push(rr * N + cc);
      rr += dr!;
      cc += dc!;
    }
    if (run.length && rr >= 0 && rr < N && cc >= 0 && cc < N && cells[rr * N + cc] === side) out.push(...run);
  }
  return out;
}

export function legalMoves(cells: Cell[], side: Side): number[] {
  const out: number[] = [];
  for (let i = 0; i < N * N; i++) if (flips(cells, i, side).length) out.push(i);
  return out;
}

export const count = (cells: Cell[], side: Side) => cells.filter((c) => c === side).length;

/** Play a move for the side to move. Returns the flipped discs, or null if illegal. */
export function play(b: Board, i: number): number[] | null {
  if (b.over) return null;
  const f = flips(b.cells, i, b.turn);
  if (!f.length) return null;
  b.cells[i] = b.turn;
  for (const j of f) b.cells[j] = b.turn;
  b.last = i;
  advance(b);
  return f;
}

/** Hand the turn on, passing or ending the game when needed. */
function advance(b: Board): void {
  const next = other(b.turn);
  b.passed = 0;
  if (legalMoves(b.cells, next).length) b.turn = next;
  else if (legalMoves(b.cells, b.turn).length) b.passed = next;
  else b.over = true;
}

export function winner(b: Board): Side | 0 {
  const d = count(b.cells, 1) - count(b.cells, 2);
  return d > 0 ? 1 : d < 0 ? 2 : 0;
}

// Classic square weights: corners are gold, squares next to them are risky.
const WEIGHTS = [
  100, -20, 10, 5, 5, 10, -20, 100,
  -20, -50, -2, -2, -2, -2, -50, -20,
  10, -2, 1, 1, 1, 1, -2, 10,
  5, -2, 1, 0, 0, 1, -2, 5,
  5, -2, 1, 0, 0, 1, -2, 5,
  10, -2, 1, 1, 1, 1, -2, 10,
  -20, -50, -2, -2, -2, -2, -50, -20,
  100, -20, 10, 5, 5, 10, -20, 100,
];

/** Squares next to a corner are only risky while the corner is empty. */
const CORNER_OF = new Map<number, number>();
for (const [corner, dr, dc] of [
  [0, 1, 1],
  [N - 1, 1, -1],
  [N * (N - 1), -1, 1],
  [N * N - 1, -1, -1],
] as const) {
  const r = Math.floor(corner / N);
  const c = corner % N;
  for (const [a, d] of [
    [0, dc],
    [dr, 0],
    [dr, dc],
  ] as const)
    CORNER_OF.set((r + a) * N + c + d, corner);
}
const cornerTaken = (cells: Cell[], i: number) => {
  const corner = CORNER_OF.get(i);
  return corner !== undefined && cells[corner] !== 0;
};

export function evaluate(b: Board, me: Side): number {
  if (b.over) {
    const d = count(b.cells, me) - count(b.cells, other(me));
    return d > 0 ? 10000 + d : d < 0 ? -10000 + d : 0;
  }
  let pos = 0;
  for (let i = 0; i < N * N; i++) {
    const v = b.cells[i];
    if (!v) continue;
    const w = cornerTaken(b.cells, i) ? 5 : WEIGHTS[i]!;
    pos += v === me ? w : -w;
  }
  const mobility = legalMoves(b.cells, me).length - legalMoves(b.cells, other(me)).length;
  return pos + 5 * mobility;
}

function search(b: Board, depth: number, alpha: number, beta: number, me: Side): number {
  if (depth === 0 || b.over) return evaluate(b, me);
  const moves = legalMoves(b.cells, b.turn);
  const maximizing = b.turn === me;
  let best = maximizing ? -Infinity : Infinity;
  for (const m of moves) {
    const next = cloneBoard(b);
    play(next, m);
    const v = search(next, depth - 1, alpha, beta, me);
    if (maximizing) {
      best = Math.max(best, v);
      alpha = Math.max(alpha, v);
    } else {
      best = Math.min(best, v);
      beta = Math.min(beta, v);
    }
    if (beta <= alpha) break;
  }
  return best;
}

/** The computer's move (-1 if it has none). Easy sometimes just takes the most discs. */
export function bestMove(b: Board, level: Difficulty, rng: () => number): number {
  const moves = legalMoves(b.cells, b.turn);
  if (!moves.length) return -1;
  if (level === 'easy' && rng() < 0.5) {
    return moves.reduce((a, m) => (flips(b.cells, m, b.turn).length + rng() > flips(b.cells, a, b.turn).length + rng() ? m : a));
  }
  const me = b.turn;
  // Corners can never be flipped back: a careful player always takes one.
  const corners = moves.filter((m) => WEIGHTS[m] === 100);
  const options = corners.length ? corners : moves;
  // Corners first helps the search prune.
  options.sort((x, y) => WEIGHTS[y]! - WEIGHTS[x]!);
  let best = options[0]!;
  let bestV = -Infinity;
  for (const m of options) {
    const next = cloneBoard(b);
    play(next, m);
    const v = search(next, DEPTH[level] - 1, -Infinity, Infinity, me) + rng() * 0.5;
    if (v > bestV) {
      bestV = v;
      best = m;
    }
  }
  return best;
}

export function winPoints(b: Board, me: Side, level: Difficulty): number {
  return WIN_POINTS[level] + MARGIN_POINTS * (count(b.cells, me) - count(b.cells, other(me)));
}
