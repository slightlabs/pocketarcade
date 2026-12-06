/**
 * Checkers rules (English draughts, public domain).
 *
 * - 8×8 board, play on the dark squares; 12 pieces each. Red starts at the
 *   bottom and moves first.
 * - Men move one square diagonally forward; kings move one square in any
 *   diagonal direction. Jump an adjacent enemy piece onto the empty square
 *   beyond to capture it, and keep jumping while you can.
 * - Capturing is compulsory (any capture may be chosen, but it must be
 *   finished). A man reaching the far row becomes a king, which ends its move.
 * - You lose with no pieces or no legal moves. Forty moves each without a
 *   capture or a man moving is a draw.
 * - Points for beating the computer: 100 / 200 / 400 by level, plus 20 for
 *   each man and 30 for each king you have left. A draw scores 50.
 */
import type { Difficulty } from '../shared/difficulty';

export const N = 8;
export type Side = 1 | 2;
/** 0 empty; 1 red man; 2 white man; 3 red king; 4 white king. */
export type Piece = 0 | 1 | 2 | 3 | 4;

export const WIN_POINTS: Record<Difficulty, number> = { easy: 100, normal: 200, hard: 400 };
export const DRAW_POINTS = 50;
export const DEPTH: Record<Difficulty, number> = { easy: 2, normal: 4, hard: 6 };
export const QUIET_LIMIT = 80; // plies (forty moves each)

export const sideOf = (p: Piece): Side | 0 => (p === 0 ? 0 : p === 1 || p === 3 ? 1 : 2);
export const isKing = (p: Piece) => p >= 3;
export const other = (s: Side): Side => (s === 1 ? 2 : 1);

export interface Move {
  from: number;
  /** Squares landed on, in order (one for a step, one per jump). */
  path: number[];
  captured: number[];
}

export interface Board {
  cells: Piece[];
  turn: Side;
  /** Plies since the last capture or man move. */
  quiet: number;
  winner: Side | 0;
  draw: boolean;
  last: Move | null;
}

export function newBoard(): Board {
  const cells = new Array<Piece>(N * N).fill(0);
  for (let r = 0; r < N; r++)
    for (let c = 0; c < N; c++) {
      if ((r + c) % 2 === 0) continue;
      if (r < 3) cells[r * N + c] = 2;
      else if (r > 4) cells[r * N + c] = 1;
    }
  return { cells, turn: 1, quiet: 0, winner: 0, draw: false, last: null };
}

export const cloneBoard = (b: Board): Board => ({ ...b, cells: [...b.cells] });

const dirsFor = (p: Piece): [number, number][] => {
  const up: [number, number][] = [
    [-1, -1],
    [-1, 1],
  ];
  const down: [number, number][] = [
    [1, -1],
    [1, 1],
  ];
  if (isKing(p)) return [...up, ...down];
  return p === 1 ? up : down;
};

const inside = (r: number, c: number) => r >= 0 && r < N && c >= 0 && c < N;

function jumpsFrom(cells: Piece[], from: number, piece: Piece, path: number[], captured: number[], out: Move[], start: number): void {
  const r = Math.floor(from / N);
  const c = from % N;
  let extended = false;
  // A man that reaches the far row stops there (it is crowned).
  const crowned = !isKing(piece) && path.length > 0 && (piece === 1 ? r === 0 : r === N - 1);
  if (!crowned)
    for (const [dr, dc] of dirsFor(piece)) {
      const mr = r + dr;
      const mc = c + dc;
      const lr = r + 2 * dr;
      const lc = c + 2 * dc;
      if (!inside(lr, lc)) continue;
      const mid = mr * N + mc;
      const land = lr * N + lc;
      if (sideOf(cells[mid]!) !== other(sideOf(piece) as Side) || captured.includes(mid)) continue;
      if (cells[land] !== 0 && land !== start) continue;
      extended = true;
      jumpsFrom(cells, land, piece, [...path, land], [...captured, mid], out, start);
    }
  if (!extended && path.length) out.push({ from: start, path, captured });
}

/** All legal moves for the side to move (captures only, if any exist). */
export function legalMoves(b: Board): Move[] {
  const jumps: Move[] = [];
  const steps: Move[] = [];
  for (let i = 0; i < N * N; i++) {
    const p = b.cells[i]!;
    if (sideOf(p) !== b.turn) continue;
    jumpsFrom(b.cells, i, p, [], [], jumps, i);
    if (jumps.length) continue;
    const r = Math.floor(i / N);
    const c = i % N;
    for (const [dr, dc] of dirsFor(p)) {
      const rr = r + dr;
      const cc = c + dc;
      if (inside(rr, cc) && b.cells[rr * N + cc] === 0) steps.push({ from: i, path: [rr * N + cc], captured: [] });
    }
  }
  return jumps.length ? jumps : steps;
}

export function applyMove(b: Board, m: Move): void {
  const piece = b.cells[m.from]!;
  b.cells[m.from] = 0;
  for (const x of m.captured) b.cells[x] = 0;
  const to = m.path[m.path.length - 1]!;
  const row = Math.floor(to / N);
  const crown = !isKing(piece) && (piece === 1 ? row === 0 : row === N - 1);
  b.cells[to] = crown ? ((piece + 2) as Piece) : piece;
  b.quiet = m.captured.length || !isKing(piece) ? 0 : b.quiet + 1;
  b.last = m;
  b.turn = other(b.turn);
  if (!b.cells.some((p) => sideOf(p) === b.turn) || !legalMoves(b).length) b.winner = other(b.turn);
  else if (b.quiet >= QUIET_LIMIT) b.draw = true;
}

export const sameMove = (a: Move, b: Move) => a.from === b.from && a.path.length === b.path.length && a.path.every((x, i) => x === b.path[i]);

export function pieces(cells: Piece[], side: Side): { men: number; kings: number } {
  let men = 0;
  let kings = 0;
  for (const p of cells)
    if (sideOf(p) === side) {
      if (isKing(p)) kings++;
      else men++;
    }
  return { men, kings };
}

export function evaluate(b: Board, me: Side): number {
  if (b.winner) return b.winner === me ? 100000 : -100000;
  if (b.draw) return 0;
  let v = 0;
  for (let i = 0; i < N * N; i++) {
    const p = b.cells[i]!;
    if (!p) continue;
    const r = Math.floor(i / N);
    const c = i % N;
    let worth = isKing(p) ? 160 : 100;
    // Men gain value as they advance; the centre is worth a little.
    if (!isKing(p)) worth += (p === 1 ? N - 1 - r : r) * 4;
    if (c >= 2 && c <= 5 && r >= 2 && r <= 5) worth += 6;
    // Keeping the back row guarded early on.
    if (!isKing(p) && ((p === 1 && r === N - 1) || (p === 2 && r === 0))) worth += 8;
    v += sideOf(p) === me ? worth : -worth;
  }
  return v;
}

function search(b: Board, depth: number, alpha: number, beta: number, me: Side): number {
  if (b.winner || b.draw) return evaluate(b, me) + (b.winner === me ? depth : -depth);
  if (depth <= 0) return evaluate(b, me);
  const moves = legalMoves(b);
  const maximizing = b.turn === me;
  let best = maximizing ? -Infinity : Infinity;
  for (const m of moves) {
    const next = cloneBoard(b);
    applyMove(next, m);
    // Keep looking while captures are pending so we don't stop mid-exchange.
    const v = search(next, depth - 1 + (m.captured.length && depth === 1 ? 1 : 0), alpha, beta, me);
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

export function bestMove(b: Board, level: Difficulty, rng: () => number): Move | null {
  const moves = legalMoves(b);
  if (!moves.length) return null;
  if (level === 'easy' && rng() < 0.35) return moves[Math.floor(rng() * moves.length)]!;
  const me = b.turn;
  let best = moves[0]!;
  let bestV = -Infinity;
  for (const m of moves) {
    const next = cloneBoard(b);
    applyMove(next, m);
    const v = search(next, DEPTH[level] - 1, -Infinity, Infinity, me) + rng() * 2;
    if (v > bestV) {
      bestV = v;
      best = m;
    }
  }
  return best;
}

export function winPoints(b: Board, me: Side, level: Difficulty): number {
  const { men, kings } = pieces(b.cells, me);
  return WIN_POINTS[level] + 20 * men + 30 * kings;
}
