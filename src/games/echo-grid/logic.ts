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

export type Twist = 'none' | 'back' | 'mirror' | 'decoy' | 'mix';
/** A Star Chart: reach the target path length; twists come every other round. */
export interface Chart {
  size: number;
  start: number;
  target: number;
  step: number;
  twist: Twist;
}
export const CHARTS: Chart[] = [
  { size: 3, start: 2, target: 5, step: 0.7, twist: 'none' },
  { size: 3, start: 3, target: 6, step: 0.65, twist: 'none' },
  { size: 4, start: 3, target: 6, step: 0.6, twist: 'none' },
  { size: 4, start: 3, target: 6, step: 0.6, twist: 'back' },
  { size: 4, start: 4, target: 7, step: 0.55, twist: 'back' },
  { size: 4, start: 3, target: 6, step: 0.6, twist: 'decoy' },
  { size: 4, start: 4, target: 7, step: 0.55, twist: 'decoy' },
  { size: 4, start: 3, target: 6, step: 0.6, twist: 'mirror' },
  { size: 4, start: 4, target: 7, step: 0.55, twist: 'mirror' },
  { size: 5, start: 4, target: 7, step: 0.55, twist: 'none' },
  { size: 5, start: 4, target: 8, step: 0.5, twist: 'decoy' },
  { size: 5, start: 4, target: 7, step: 0.5, twist: 'back' },
  { size: 5, start: 4, target: 8, step: 0.5, twist: 'mirror' },
  { size: 5, start: 5, target: 8, step: 0.45, twist: 'mix' },
  { size: 5, start: 5, target: 9, step: 0.42, twist: 'mix' },
];
export const CHART_LIVES = 3;
/** Stars: three for no slips, two for one, one for getting there. */
export const chartStars = (slips: number) => (slips === 0 ? 3 : slips === 1 ? 2 : 1);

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
  /** Tap the mirror image (left and right swapped). */
  mirrored: boolean;
  /** What plays: the path, with red decoy flashes mixed in on decoy rounds. */
  show: { cell: number; decoy: boolean }[];
  /** Star Chart being played, if any. */
  chart?: number;
  slips: number;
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
  const r: EchoRun = {
    level,
    round: 0,
    length: level.start,
    path: makePath(rng, level.size, level.start),
    reversed: false,
    mirrored: false,
    show: [],
    slips: 0,
    done: 0,
    lives: LIVES,
    score: 0,
    longest: 0,
    backTried: 0,
    backPassed: 0,
    over: false,
  };
  nextRound(r, rng, false);
  return r;

}

export function createChartRun(rng: () => number, i: number): EchoRun {
  const c = CHARTS[i]!;
  const r = createRun(rng, 'normal');
  r.level = { size: c.size, start: c.start, step: c.step, backwards: false };
  r.chart = i;
  r.lives = CHART_LIVES;
  r.length = c.start;
  nextRound(r, rng, false);
  return r;
}

/** The twist on this round of a chart: every other round, and 'mix' cycles through them. */
export function twistOf(r: EchoRun): Exclude<Twist, 'mix'> {
  if (r.chart === undefined) return isReversedRound(r.level, r.round) ? 'back' : 'none';
  const t = CHARTS[r.chart]!.twist;
  if (t === 'none' || r.round % 2 === 0) return 'none';
  if (t !== 'mix') return t;
  return (['back', 'mirror', 'decoy'] as const)[((r.round - 1) / 2) % 3]!;
}

export const mirrorCell = (cell: number, size: number) => Math.floor(cell / size) * size + (size - 1 - (cell % size));
/** The chart is won once a path of the target length is remembered. */
export const chartWon = (r: EchoRun) => r.chart !== undefined && r.longest >= CHARTS[r.chart]!.target;

/** The cell the player should tap next. */
export const expected = (r: EchoRun) => {
  const c = r.reversed ? r.path[r.path.length - 1 - r.done]! : r.path[r.done]!;
  return r.mirrored ? mirrorCell(c, r.level.size) : c;
};

export type TapResult = 'ok' | 'round' | 'slip' | 'over';

/** Tap a cell; 'round' when the path is complete, 'slip' on a mistake, 'over' on the last one. */
export function tap(r: EchoRun, cell: number): TapResult {
  if (r.over) return 'over';
  if (cell !== expected(r)) {
    r.lives--;
    r.slips++;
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
  const tw = twistOf(r);
  r.reversed = tw === 'back';
  r.mirrored = tw === 'mirror';
  r.path = makePath(rng, r.level.size, r.length);
  r.show = r.path.map((cell) => ({ cell, decoy: false }));
  if (tw === 'decoy') {
    // A red flash or two, never on a cell next to it in the show.
    for (let k = 0; k < 1 + Math.floor(r.length / 4); k++) {
      const at = 1 + Math.floor(rng() * (r.show.length - 1));
      let cell = Math.floor(rng() * r.level.size * r.level.size);
      while (cell === r.show[at - 1]!.cell || cell === r.show[at]?.cell) cell = Math.floor(rng() * r.level.size * r.level.size);
      r.show.splice(at, 0, { cell, decoy: true });
    }
  }
  r.done = 0;
}
