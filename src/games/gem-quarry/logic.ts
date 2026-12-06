import type { Direction } from '../shared/contract';
import type { Difficulty } from '../shared/difficulty';

/**
 * Gem Quarry rules (an original sliding-merge puzzle with stones):
 * - A 5×5 board. Each cell is empty (0), a gem (level 1, 2, 3, …) or a stone
 *   (a negative number: -n means n more hits to break it).
 * - A move slides every gem as far as it can in one direction. Stones never
 *   move; gems stop against them.
 * - Two equal gems that collide fuse into one gem of the next level. A gem
 *   fuses at most once per move.
 * - Each fusion hits every stone beside it (up, down, left or right). A stone
 *   with no hits left crumbles and leaves an empty cell.
 * - After any move that changed the board, a new gem appears in an empty cell.
 *   Every few moves a stone drops in too.
 * - The run ends when no move can change the board.
 */

export type Board = number[];

export const SIZE = 5;
export const POINTS_PER_LEVEL = 10;
export const POINTS_PER_HIT = 15;
export const POINTS_PER_BREAK = 60;

export interface Settings {
  /** Moves between stones. */
  every: number;
  /** Hits a new stone takes to break. */
  hits: number;
}

export const SETTINGS: Record<Difficulty, Settings> = {
  easy: { every: 12, hits: 1 },
  normal: { every: 9, hits: 2 },
  hard: { every: 6, hits: 2 },
};

export interface GemMove {
  from: number;
  to: number;
  level: number; // level before fusing
}

export interface SlideResult {
  board: Board;
  moved: boolean;
  gained: number;
  moves: GemMove[];
  /** Cells that received a fused gem this move. */
  fused: number[];
  /** Stones that were hit but still stand. */
  cracked: number[];
  /** Stones that crumbled this move. */
  broken: number[];
}

export interface QuarryState {
  size: number;
  settings: Settings;
  board: Board;
  score: number;
  highest: number;
  /** Moves left until the next stone drops. */
  untilStone: number;
  stonesBroken: number;
  over: boolean;
}

export const isStone = (v: number) => v < 0;
export const isGem = (v: number) => v > 0;

export function emptyBoard(size: number): Board {
  return new Array<number>(size * size).fill(0);
}

/** Cell indices for each line, ordered from the edge gems slide towards. */
function lines(size: number, dir: Direction): number[][] {
  const out: number[][] = [];
  for (let a = 0; a < size; a++) {
    const line: number[] = [];
    for (let b = 0; b < size; b++) {
      if (dir === 'left') line.push(a * size + b);
      else if (dir === 'right') line.push(a * size + (size - 1 - b));
      else if (dir === 'up') line.push(b * size + a);
      else line.push((size - 1 - b) * size + a);
    }
    out.push(line);
  }
  return out;
}

export function neighbours(idx: number, size: number): number[] {
  const x = idx % size;
  const out: number[] = [];
  if (x > 0) out.push(idx - 1);
  if (x < size - 1) out.push(idx + 1);
  if (idx >= size) out.push(idx - size);
  if (idx + size < size * size) out.push(idx + size);
  return out;
}

export function slide(board: Board, size: number, dir: Direction): SlideResult {
  const next = emptyBoard(size);
  const moves: GemMove[] = [];
  const fused: number[] = [];
  let gained = 0;
  let moved = false;

  for (const line of lines(size, dir)) {
    let target = 0; // next free slot in this line
    let last = 0; // level at slot target-1 that may still fuse
    line.forEach((idx, k) => {
      const v = board[idx]!;
      if (isStone(v)) {
        // Stones stay put and start a fresh run of slots behind them.
        next[idx] = v;
        target = k + 1;
        last = 0;
        return;
      }
      if (!v) return;
      if (last === v) {
        const dest = line[target - 1]!;
        next[dest] = v + 1;
        gained += POINTS_PER_LEVEL * (v + 1);
        fused.push(dest);
        moves.push({ from: idx, to: dest, level: v });
        moved = true;
        last = 0;
      } else {
        const dest = line[target]!;
        next[dest] = v;
        moves.push({ from: idx, to: dest, level: v });
        if (dest !== idx) moved = true;
        last = v;
        target++;
      }
    });
  }

  // Each fusion hits the stones beside it.
  const cracked = new Set<number>();
  const broken: number[] = [];
  for (const cell of fused) {
    for (const n of neighbours(cell, size)) {
      if (!isStone(next[n]!)) continue;
      next[n] = next[n]! + 1;
      gained += POINTS_PER_HIT;
      if (next[n] === 0) {
        gained += POINTS_PER_BREAK;
        broken.push(n);
        cracked.delete(n);
      } else cracked.add(n);
    }
  }

  return { board: next, moved, gained, moves, fused, cracked: [...cracked], broken };
}

export function emptyCells(board: Board): number[] {
  const out: number[] = [];
  board.forEach((v, i) => v === 0 && out.push(i));
  return out;
}

/** Place a new gem; returns its index or -1 if the board is full. */
export function spawnGem(board: Board, rng: () => number): number {
  const free = emptyCells(board);
  if (free.length === 0) return -1;
  const idx = free[Math.floor(rng() * free.length)]!;
  board[idx] = rng() < 0.12 ? 2 : 1;
  return idx;
}

/** Drop a stone into an empty cell; returns its index or -1 if there's no room. */
export function spawnStone(board: Board, hits: number, rng: () => number): number {
  const free = emptyCells(board);
  if (free.length === 0) return -1;
  const idx = free[Math.floor(rng() * free.length)]!;
  board[idx] = -hits;
  return idx;
}

export function canMove(board: Board, size: number): boolean {
  return (['left', 'right', 'up', 'down'] as const).some((d) => slide(board, size, d).moved);
}

export function createQuarryState(difficulty: Difficulty, rng: () => number, size = SIZE): QuarryState {
  const settings = SETTINGS[difficulty];
  const board = emptyBoard(size);
  spawnGem(board, rng);
  spawnGem(board, rng);
  return { size, settings, board, score: 0, highest: Math.max(...board), untilStone: settings.every, stonesBroken: 0, over: false };
}

export interface TurnResult extends SlideResult {
  spawned: number;
  /** Where a stone dropped this turn, or -1. */
  stone: number;
}

/** Apply a full turn (slide, stone hits, spawns, game-over check). Mutates state. */
export function playTurn(state: QuarryState, dir: Direction, rng: () => number): TurnResult | null {
  if (state.over) return null;
  const result = slide(state.board, state.size, dir);
  if (!result.moved) return null;
  state.board = result.board;
  state.score += result.gained;
  state.stonesBroken += result.broken.length;
  const spawned = spawnGem(state.board, rng);
  let stone = -1;
  state.untilStone--;
  if (state.untilStone <= 0) {
    stone = spawnStone(state.board, state.settings.hits, rng);
    state.untilStone = state.settings.every;
  }
  state.highest = Math.max(state.highest, ...state.board);
  state.over = !canMove(state.board, state.size);
  return { ...result, spawned, stone };
}
