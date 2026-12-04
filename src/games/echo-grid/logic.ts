/**
 * Echo Grid: watch a path light up across the grid, then tap it back.
 *
 * - Each round the path is one step longer. A slip costs a life and replays a
 *   new path of the same length; two slips end the game.
 * - On Hard, every third round must be tapped back in reverse order, which
 *   works your memory harder than repeating it.
 * - Scores grow with the length of the path you remember.
 */
import type { Difficulty } from '../shared/difficulty';

export const LIVES = 2;

export interface EchoLevel {
  size: number;
  start: number;
  /** Seconds each cell stays lit while the path plays. */
  step: number;
  backwards: boolean;
}

export const LEVELS: Record<Difficulty, EchoLevel> = {
  easy: { size: 3, start: 2, step: 0.7, backwards: false },
  normal: { size: 4, start: 3, step: 0.55, backwards: false },
  hard: { size: 4, start: 4, step: 0.45, backwards: true },
};

export interface EchoRun {
  level: EchoLevel;
  round: number;
  length: number;
  path: number[];
  /** Tap the path back in reverse this round. */
  reversed: boolean;
  /** Cells tapped so far this round. */
  done: number;
  lives: number;
  score: number;
  longest: number;
  /** Rounds tried and passed in reverse (Hard). */
  backTried: number;
  backPassed: number;
  over: boolean;
}

/** A random path: no cell twice in a row, and not straight back where it came from. */
export function makePath(rng: () => number, size: number, length: number): number[] {
  const path: number[] = [];
  while (path.length < length) {
    const c = Math.floor(rng() * size * size);
    if (c === path[path.length - 1] || c === path[path.length - 2]) continue;
    path.push(c);
  }
  return path;
}

export const isReversedRound = (level: EchoLevel, round: number) => level.backwards && round % 3 === 2;

export function createRun(rng: () => number, diff: Difficulty): EchoRun {
  const level = LEVELS[diff];
  return {
    level,
    round: 0,
    length: level.start,
    path: makePath(rng, level.size, level.start),
    reversed: false,
    done: 0,
    lives: LIVES,
    score: 0,
    longest: 0,
    backTried: 0,
    backPassed: 0,
    over: false,
  };
}

/** The cell the player should tap next. */
export const expected = (r: EchoRun) => (r.reversed ? r.path[r.path.length - 1 - r.done]! : r.path[r.done]!);

export type TapResult = 'ok' | 'round' | 'slip' | 'over';

/** Tap a cell; 'round' when the path is complete, 'slip' on a mistake, 'over' on the last one. */
export function tap(r: EchoRun, cell: number): TapResult {
  if (r.over) return 'over';
  if (cell !== expected(r)) {
    r.lives--;
    if (r.reversed) r.backTried++;
    if (r.lives <= 0) {
      r.over = true;
      return 'over';
    }
    return 'slip';
  }
  r.done++;
  if (r.done < r.path.length) return 'ok';
  r.score += r.length * 10 + (r.reversed ? 5 * r.length : 0);
  r.longest = Math.max(r.longest, r.length);
  if (r.reversed) {
    r.backTried++;
    r.backPassed++;
  }
  return 'round';
}

/** Set up the next path: one longer after a pass, the same length after a slip. */
export function nextRound(r: EchoRun, rng: () => number, passed: boolean): void {
  if (passed) {
    r.round++;
    r.length++;
  }
  r.reversed = isReversedRound(r.level, r.round);
  r.path = makePath(rng, r.level.size, r.length);
  r.done = 0;
}
