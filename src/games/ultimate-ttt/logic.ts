/**
 * Ultimate tic-tac-toe (a public-domain variant of noughts and crosses).
 *
 * - Nine small boards make one big board. Win a small board with three in
 *   a row; win the game with three small boards in a row.
 * - Where you play inside a small board sends your opponent to the matching
 *   small board. If that board is already won or full, they may play anywhere.
 * - A full big board with no line is a draw.
 * - Cells are `board * 9 + cell`, both numbered 0–8 left to right, top down.
 * - Points for beating the computer: 100 / 200 / 400 by level plus 10 per
 *   small board you won. A draw scores 50.
 */
import type { Difficulty } from '../shared/difficulty';

export type Player = 1 | 2;
/** 0 open, 1 X, 2 O, 3 full with no winner. */
export type Owner = 0 | 1 | 2 | 3;

export const WIN_POINTS: Record<Difficulty, number> = { easy: 100, normal: 200, hard: 400 };
export const DRAW_POINTS = 50;
export const DEPTH: Record<Difficulty, number> = { easy: 2, normal: 4, hard: 6 };

export const LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
] as const;

export interface Board {
  cells: number[];
  small: Owner[];
  turn: Player;
  /** Small board the next move must go in, or -1 for anywhere. */
  forced: number;
  winner: Player | 0;
  draw: boolean;
  last: number;
}

export const other = (p: Player): Player => (p === 1 ? 2 : 1);

export function newBoard(): Board {
  return { cells: new Array<number>(81).fill(0), small: new Array<Owner>(9).fill(0), turn: 1, forced: -1, winner: 0, draw: false, last: -1 };
}

export const cloneBoard = (b: Board): Board => ({ ...b, cells: [...b.cells], small: [...b.small] });

/** Winner of a 3×3 grid read through `get`, 0 if none. */
function lineWinner(get: (i: number) => number): Player | 0 {
  for (const [a, c, d] of LINES) {
    const v = get(a);
    if ((v === 1 || v === 2) && v === get(c) && v === get(d)) return v;
  }
  return 0;
}

export function legalMoves(b: Board): number[] {
  if (b.winner || b.draw) return [];
  const out: number[] = [];
  for (let s = 0; s < 9; s++) {
    if (b.small[s] || (b.forced >= 0 && b.forced !== s)) continue;
    for (let c = 0; c < 9; c++) if (!b.cells[s * 9 + c]) out.push(s * 9 + c);
  }
  return out;
}

export function play(b: Board, i: number): void {
  const s = Math.floor(i / 9);
  const c = i % 9;
  b.cells[i] = b.turn;
  b.last = i;
  const w = lineWinner((k) => b.cells[s * 9 + k]!);
  if (w) b.small[s] = w;
  else if ([0, 1, 2, 3, 4, 5, 6, 7, 8].every((k) => b.cells[s * 9 + k])) b.small[s] = 3;
  const big = lineWinner((k) => b.small[k]!);
  if (big) b.winner = big;
  else if (b.small.every(Boolean)) b.draw = true;
  b.forced = b.small[c] ? -1 : c;
  b.turn = other(b.turn);
}

export const boardsWon = (b: Board, p: Player) => b.small.filter((o) => o === p).length;

const SQUARE = [3, 2, 3, 2, 4, 2, 3, 2, 3];

/** Score of a 3×3 grid for player p: open lines with two (or one) of ours. */
function gridScore(get: (i: number) => number, p: Player): number {
  let v = 0;
  const o = other(p);
  for (const line of LINES) {
    let mine = 0;
    let theirs = 0;
    let dead = false;
    for (const k of line) {
      const x = get(k);
      if (x === p) mine++;
      else if (x === o) theirs++;
      else if (x === 3) dead = true;
    }
    if (dead || (mine && theirs)) continue;
    if (mine === 2) v += 6;
    else if (mine === 1) v += 1;
    if (theirs === 2) v -= 6;
    else if (theirs === 1) v -= 1;
  }
  return v;
}

/** How good the position is for the side to move. */
export function evaluate(b: Board): number {
  const p = b.turn;
  const o = other(p);
  let v = 0;
  for (let s = 0; s < 9; s++) {
    const own = b.small[s];
    if (own === p) v += 25 * SQUARE[s]!;
    else if (own === o) v -= 25 * SQUARE[s]!;
    else if (!own) v += gridScore((k) => b.cells[s * 9 + k]!, p) * (SQUARE[s]! / 3);
  }
  v += gridScore((k) => b.small[k]!, p) * 30;
  // Being sent anywhere is a gift to whoever moves.
  if (b.forced < 0) v += 8;
  return v;
}

const WIN = 1e6;
/** Positions examined per move, by level: keeps every move quick. */
export const BUDGET: Record<Difficulty, number> = { easy: 2000, normal: 25000, hard: 120000 };

class OutOfTime extends Error {}

function negamax(b: Board, depth: number, alpha: number, beta: number, count: { n: number; max: number }): number {
  if (b.winner) return -WIN - depth; // the player who just moved won
  if (b.draw) return 0;
  if (depth === 0) return evaluate(b);
  if (++count.n > count.max) throw new OutOfTime();
  let best = -Infinity;
  for (const m of legalMoves(b)) {
    const next = cloneBoard(b);
    play(next, m);
    const v = -negamax(next, depth - 1, -beta, -alpha, count);
    if (v > best) best = v;
    if (v > alpha) alpha = v;
    if (alpha >= beta) break;
  }
  return best;
}

/** Deepen one ply at a time until the level's depth or node budget runs out. */
export function bestMove(b: Board, level: Difficulty, rng: () => number): number {
  let moves = legalMoves(b);
  if (level === 'easy' && rng() < 0.35) return moves[Math.floor(rng() * moves.length)]!;
  const noise = new Map(moves.map((m) => [m, rng() * 2]));
  let best = moves[0]!;
  const count = { n: 0, max: BUDGET[level] };
  for (let depth = 1; depth <= DEPTH[level]; depth++) {
    try {
      let alpha = -Infinity;
      let pick = moves[0]!;
      const scored: [number, number][] = [];
      for (const m of moves) {
        const next = cloneBoard(b);
        play(next, m);
        const v = -negamax(next, depth - 1, -Infinity, -alpha, count) + noise.get(m)!;
        scored.push([m, v]);
        if (v > alpha) {
          alpha = v;
          pick = m;
        }
      }
      best = pick;
      if (alpha > WIN / 2) break; // a forced win: take it
      // Search the best moves first next time.
      moves = scored.sort((x, y) => y[1] - x[1]).map(([m]) => m);
    } catch (e) {
      if (!(e instanceof OutOfTime)) throw e;
      break;
    }
  }
  return best;
}

export const winPoints = (b: Board, p: Player, level: Difficulty) => WIN_POINTS[level] + 10 * boardsWon(b, p);
