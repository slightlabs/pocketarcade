import type { Direction } from '../shared/contract';

/**
 * Tile Fuse rules (an original sliding-merge puzzle):
 * - Square board; each cell is empty (0) or holds a tile level (1, 2, 3, …).
 * - A move slides every tile as far as it can in one direction.
 * - Two equal tiles that collide fuse into one tile of the next level.
 *   A tile fuses at most once per move.
 * - After any move that changed the board, a new level-1 tile (sometimes
 *   level 2) appears in a random empty cell.
 * - Reaching the goal level (it depends on the board size) wins; the player
 *   can keep sliding for a higher score.
 * - A few undos per run take back the last move (one move at a time).
 * - The run ends when no move can change the board.
 */

export type Board = number[];

export interface TileMove {
  from: number; // cell index before the move
  to: number; // cell index after the move
  level: number; // level before fusing
}

export interface SlideResult {
  board: Board;
  moved: boolean;
  gained: number;
  moves: TileMove[];
  /** Cells that received a fused tile this move. */
  fused: number[];
}

export const POINTS_PER_LEVEL = 10;
/** Undos each run. */
export const UNDOS = 3;

/** The level that wins on each board size: bigger boards aim higher. */
export function goalFor(size: number): number {
  return size <= 4 ? 11 : size === 5 ? 12 : 13;
}

interface Snapshot {
  board: Board;
  score: number;
  highest: number;
  moves: number;
  won: boolean;
}

export interface FuseState {
  size: number;
  board: Board;
  score: number;
  highest: number;
  over: boolean;
  /** Moves made (an undo takes one back). */
  moves: number;
  goal: number;
  won: boolean;
  undosLeft: number;
  /** The state before the last move, while it can still be undone. */
  prev: Snapshot | null;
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
  const fused: number[] = [];
  let gained = 0;
  let moved = false;

  for (const line of lines(size, dir)) {
    let target = 0; // next free slot in this line
    let lastLevel = 0; // level at slot target-1 that may still fuse
    for (const idx of line) {
      const level = board[idx]!;
      if (!level) continue;
      if (lastLevel === level) {
        // Fuse into the previous tile.
        const dest = line[target - 1]!;
        next[dest] = level + 1;
        gained += POINTS_PER_LEVEL * (level + 1);
        fused.push(dest);
        moves.push({ from: idx, to: dest, level });
        moved = true;
        lastLevel = 0;
      } else {
        const dest = line[target]!;
        next[dest] = level;
        moves.push({ from: idx, to: dest, level });
        if (dest !== idx) moved = true;
        lastLevel = level;
        target++;
      }
    }
  }
  return { board: next, moved, gained, moves, fused };
}

export function emptyCells(board: Board): number[] {
  const out: number[] = [];
  board.forEach((v, i) => !v && out.push(i));
  return out;
}

/** Place a new tile; returns its index or -1 if the board is full. */
export function spawn(board: Board, rng: () => number): number {
  const free = emptyCells(board);
  if (free.length === 0) return -1;
  const idx = free[Math.floor(rng() * free.length)]!;
  board[idx] = rng() < 0.12 ? 2 : 1;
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

export function createFuseState(size: number, rng: () => number): FuseState {
  const board = emptyBoard(size);
  spawn(board, rng);
  spawn(board, rng);
  return { size, board, score: 0, highest: Math.max(...board), over: false, moves: 0, goal: goalFor(size), won: false, undosLeft: UNDOS, prev: null };
}

export interface TurnResult extends SlideResult {
  spawned: number;
  /** True on the move that first reaches the goal level. */
  reachedGoal: boolean;
}

/** Apply a full turn (slide + spawn + game-over check). Mutates state. */
export function playTurn(state: FuseState, dir: Direction, rng: () => number): TurnResult | null {
  if (state.over) return null;
  const result = slide(state.board, state.size, dir);
  if (!result.moved) return null;
  state.prev = { board: state.board.slice(), score: state.score, highest: state.highest, moves: state.moves, won: state.won };
  state.board = result.board;
  state.score += result.gained;
  state.moves++;
  const spawned = spawn(state.board, rng);
  state.highest = Math.max(...state.board);
  const reachedGoal = !state.won && state.highest >= state.goal;
  if (reachedGoal) state.won = true;
  state.over = !canMove(state.board, state.size);
  return { ...result, spawned, reachedGoal };
}

export const canUndo = (state: FuseState) => !state.over && state.undosLeft > 0 && state.prev !== null;

/** Take back the last move. Returns false when there's nothing to undo or no undos left. */
export function undo(state: FuseState): boolean {
  if (!canUndo(state)) return false;
  const p = state.prev!;
  state.board = p.board;
  state.score = p.score;
  state.highest = p.highest;
  state.moves = p.moves;
  state.won = p.won;
  state.prev = null;
  state.undosLeft--;
  return true;
}
