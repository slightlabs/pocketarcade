import type { Direction } from '../shared/contract';

/**
 * 2048 rules (the classic number-merging puzzle):
 * - Square board; each cell is empty (0) or holds a tile worth a power of
 *   two (2, 4, 8, …).
 * - A move slides every tile as far as it can in one direction. Two equal
 *   tiles that collide merge into one tile worth double; each tile merges at
 *   most once per move.
 * - After any move that changed the board, a new tile appears in a random
 *   empty cell: a 2 (90%) or a 4 (10%).
 * - Merging scores the new tile's value. Reaching the 2048 tile wins the
 *   puzzle; the player can keep sliding for a higher score.
 * - Undo takes back the last move, one at a time.
 * - The run ends when no move can change the board.
 */

export type Board = number[];

export interface TileMove {
  from: number; // cell index before the move
  to: number; // cell index after the move
  value: number; // tile value before any merge
}

export interface SlideResult {
  board: Board;
  moved: boolean;
  gained: number;
  moves: TileMove[];
  /** Cells that received a merged (doubled) tile this move. */
  merged: number[];
  /** Cell the new tile spawned in, or -1. */
  spawned: number;
}

export const WIN_TILE = 2048;
/** Snapshots kept for undo; older ones drop off. */
export const HISTORY_MAX = 300;

interface Snapshot {
  board: Board;
  score: number;
  moves: number;
  maxTile: number;
  won: boolean;
}

export interface MergeState {
  size: number;
  board: Board;
  score: number;
  /** Moves made (an undo takes one back). */
  moves: number;
  /** Largest tile on the board. */
  maxTile: number;
  /** A 2048 tile has been made (the win banner shows once). */
  won: boolean;
  over: boolean;
  history: Snapshot[];
}

export function emptyBoard(size: number): Board {
  return new Array<number>(size * size).fill(0);
}

/** Cell indices for each line, ordered from the edge tiles slide towards. */
function lines(size: number, dir: Direction): number[][] {
  const out: number[][] = [];
  for (let a = 0; a < size; a++) {
    const line: number[] = [];
    for (let b = 0; b < size; b++) {
      switch (dir) {
        case 'left':
          line.push(a * size + b);
          break;
        case 'right':
          line.push(a * size + (size - 1 - b));
          break;
        case 'up':
          line.push(b * size + a);
          break;
        case 'down':
          line.push((size - 1 - b) * size + a);
          break;
      }
    }
    out.push(line);
  }
  return out;
}

export function slide(board: Board, size: number, dir: Direction): SlideResult {
  const next = emptyBoard(size);
  const moves: TileMove[] = [];
  const merged: number[] = [];
  let gained = 0;
  let moved = false;

  for (const line of lines(size, dir)) {
    let target = 0; // next free slot in this line
    // The tile at slot `target - 1`: it may still absorb one equal tile.
    let lastValue = 0;
    let lastCanMerge = false;
    for (const idx of line) {
      const value = board[idx]!;
      if (!value) continue;
      if (lastCanMerge && lastValue === value) {
        // Merge into the previous tile.
        const dest = line[target - 1]!;
        next[dest] = value * 2;
        gained += value * 2;
        merged.push(dest);
        moves.push({ from: idx, to: dest, value });
        moved = true;
        lastCanMerge = false;
      } else {
        const dest = line[target]!;
        next[dest] = value;
        moves.push({ from: idx, to: dest, value });
        if (dest !== idx) moved = true;
        lastValue = value;
        lastCanMerge = true;
        target++;
      }
    }
  }
  return { board: next, moved, gained, moves, merged, spawned: -1 };
}

export function emptyCells(board: Board): number[] {
  const out: number[] = [];
  board.forEach((v, i) => !v && out.push(i));
  return out;
}

/** Place a new tile (a 2, or rarely a 4); returns its index or -1 if full. */
export function spawn(board: Board, rng: () => number): number {
  const free = emptyCells(board);
  if (free.length === 0) return -1;
  const idx = free[Math.floor(rng() * free.length)]!;
  board[idx] = rng() < 0.9 ? 2 : 4;
  return idx;
}

export function canMove(board: Board, size: number): boolean {
  for (let i = 0; i < board.length; i++) {
    const v = board[i]!;
    if (!v) return true;
    const x = i % size;
    if (x < size - 1 && board[i + 1] === v) return true;
    if (i + size < board.length && board[i + size] === v) return true;
  }
  return false;
}

export function maxTile(board: Board): number {
  return board.reduce((m, v) => Math.max(m, v), 0);
}

export function createMergeState(size: number, rng: () => number): MergeState {
  const board = emptyBoard(size);
  spawn(board, rng);
  spawn(board, rng);
  return { size, board, score: 0, moves: 0, maxTile: maxTile(board), won: false, over: false, history: [] };
}

export interface TurnResult extends SlideResult {
  /** True on the move that first reaches the 2048 tile. */
  reachedWin: boolean;
}

/** Apply a full turn (slide + spawn + game-over check). Mutates state. */
export function playMove(state: MergeState, dir: Direction, rng: () => number): TurnResult | null {
  if (state.over) return null;
  const result = slide(state.board, state.size, dir);
  if (!result.moved) return null;
  state.history.push({
    board: state.board.slice(),
    score: state.score,
    moves: state.moves,
    maxTile: state.maxTile,
    won: state.won,
  });
  if (state.history.length > HISTORY_MAX) state.history.shift();
  state.board = result.board;
  state.score += result.gained;
  state.moves++;
  result.spawned = spawn(state.board, rng);
  state.maxTile = maxTile(state.board);
  const reachedWin = !state.won && state.maxTile >= WIN_TILE;
  if (reachedWin) state.won = true;
  state.over = !canMove(state.board, state.size);
  return { ...result, reachedWin };
}

/** Take back the last move. Returns false when there's nothing to undo or the run is over. */
export function undo(state: MergeState): boolean {
  if (state.over || !state.history.length) return false;
  const p = state.history.pop()!;
  state.board = p.board;
  state.score = p.score;
  state.moves = p.moves;
  state.maxTile = p.maxTile;
  state.won = p.won;
  return true;
}
