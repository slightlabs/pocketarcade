import type { Difficulty } from '../shared/difficulty';

/**
 * Number Forge rules:
 * - Six numbers and a target. Pick two numbers and + − × ÷ to forge them into
 *   their result, which takes their place. Repeat with any numbers left.
 * - Only whole, positive numbers: subtraction and division always take the
 *   larger number first, and division must come out exactly.
 * - Hit the target exactly for 100 points, or finish with the closest number
 *   you made for fewer. A run is five rounds.
 * Every puzzle is built by forging its own numbers, so it can be solved, and
 * the recipe that built it is shown afterwards as "one way".
 */

export type Op = '+' | '−' | '×' | '÷';
export const OPS: Op[] = ['+', '−', '×', '÷'];
export const ROUNDS = 5;

export interface Step {
  a: number;
  op: Op;
  b: number;
  result: number;
}

export interface Puzzle {
  numbers: number[];
  target: number;
  /** Steps that build the target from the numbers. */
  solution: Step[];
}

interface Level {
  small: number;
  large: number;
  smallMax: number;
  min: number;
  max: number;
  steps: [number, number];
  /** Points reach zero at this distance from the target. */
  tolerance: number;
}

export const LEVELS: Record<Difficulty, Level> = {
  easy: { small: 6, large: 0, smallMax: 10, min: 12, max: 60, steps: [2, 3], tolerance: 6 },
  normal: { small: 4, large: 2, smallMax: 10, min: 101, max: 500, steps: [3, 4], tolerance: 11 },
  hard: { small: 5, large: 1, smallMax: 10, min: 201, max: 999, steps: [3, 5], tolerance: 11 },
};
const LARGE = [25, 50, 75, 100];

/** Forge two numbers; null if the result wouldn't be a whole positive number. */
export function forge(x: number, op: Op, y: number): Step | null {
  const a = op === '−' || op === '÷' ? Math.max(x, y) : x;
  const b = op === '−' || op === '÷' ? Math.min(x, y) : y;
  let result: number;
  switch (op) {
    case '+':
      result = a + b;
      break;
    case '−':
      result = a - b;
      break;
    case '×':
      result = a * b;
      break;
    case '÷':
      result = b !== 0 && a % b === 0 ? a / b : NaN;
      break;
  }
  if (!Number.isInteger(result) || result <= 0) return null;
  return { a, op, b, result };
}

export const stepText = (s: Step) => `${s.a} ${s.op} ${s.b} = ${s.result}`;

export function roundPoints(target: number, best: number, diff: Difficulty): number {
  const d = Math.abs(target - best);
  if (d === 0) return 100;
  return Math.max(0, Math.round(70 * (1 - d / LEVELS[diff].tolerance)));
}

const pick = <T>(arr: T[], rng: () => number): T => arr[Math.floor(rng() * arr.length)]!;

export function generatePuzzle(rng: () => number, diff: Difficulty): Puzzle {
  const lv = LEVELS[diff];
  for (let attempt = 0; attempt < 2000; attempt++) {
    const numbers: number[] = [];
    for (let i = 0; i < lv.small; i++) {
      let n: number;
      do n = 1 + Math.floor(rng() * lv.smallMax);
      while (numbers.filter((m) => m === n).length >= 2);
      numbers.push(n);
    }
    const large = [...LARGE];
    for (let i = 0; i < lv.large; i++) numbers.push(large.splice(Math.floor(rng() * large.length), 1)[0]!);

    // Forge random pairs, remembering which steps fed each number.
    const pool = numbers.map((v) => ({ v, deps: [] as number[] }));
    const steps: Step[] = [];
    const want = lv.steps[0] + Math.floor(rng() * (lv.steps[1] - lv.steps[0] + 1));
    let tries = 0;
    while (steps.length < want && tries++ < 60) {
      const i = Math.floor(rng() * pool.length);
      let j = Math.floor(rng() * (pool.length - 1));
      if (j >= i) j++;
      const p = pool[i]!;
      const q = pool[j]!;
      const op = pick(OPS, rng);
      const s = forge(p.v, op, q.v);
      // Skip steps that teach nothing (× 1, ÷ 1, or giving back an operand) and huge numbers.
      if (!s || s.result === s.a || s.result === s.b || s.result > lv.max * 3) continue;
      if (diff === 'easy' && (op === '×' || op === '÷') && s.result > 60) continue;
      const deps = [...p.deps, ...q.deps, steps.length];
      steps.push(s);
      pool.splice(Math.max(i, j), 1);
      pool.splice(Math.min(i, j), 1);
      pool.push({ v: s.result, deps });
    }
    const last = pool[pool.length - 1]!;
    const target = last.v;
    if (steps.length < want || target < lv.min || target > lv.max || numbers.includes(target)) continue;
    const solution = [...new Set(last.deps)].sort((x, y) => x - y).map((k) => steps[k]!);
    if (solution.length < lv.steps[0]) continue;
    return { numbers, target, solution };
  }
  // Practically unreachable; a fixed puzzle keeps the game playable.
  return { numbers: [2, 3, 4, 5, 6, 25], target: 150, solution: [forge(25, '×', 6)!] };
}

/** One round's board: six slots, emptied as numbers are forged together. */
export interface Round {
  puzzle: Puzzle;
  tiles: (number | null)[];
  history: { tiles: (number | null)[]; step: Step }[];
}

export const newRound = (puzzle: Puzzle): Round => ({ puzzle, tiles: [...puzzle.numbers], history: [] });

/** Forge slot `i` into slot `j`; the result lands in `j`. */
export function playForge(r: Round, i: number, op: Op, j: number): Step | null {
  const x = r.tiles[i];
  const y = r.tiles[j];
  if (i === j || x == null || y == null) return null;
  const s = forge(x, op, y);
  if (!s) return null;
  r.history.push({ tiles: [...r.tiles], step: s });
  r.tiles[i] = null;
  r.tiles[j] = s.result;
  return s;
}

export function undo(r: Round): boolean {
  const h = r.history.pop();
  if (!h) return false;
  r.tiles = h.tiles;
  return true;
}

export function restart(r: Round): void {
  r.tiles = [...r.puzzle.numbers];
  r.history = [];
}

/** The number on the board (or made earlier this round) closest to the target. */
export function closest(r: Round): number {
  const seen = [...r.puzzle.numbers, ...r.history.map((h) => h.step.result), ...r.tiles.filter((t): t is number => t != null)];
  return seen.reduce((best, v) => (Math.abs(v - r.puzzle.target) < Math.abs(best - r.puzzle.target) ? v : best));
}

export const solved = (r: Round) => r.tiles.includes(r.puzzle.target);
