/**
 * Kakuro (cross sums): fill the white cells with 1–9 so each run adds up to
 * its clue, with no digit repeated within a run.
 *
 * - The grid's first row and column are clue cells. Layouts are random with
 *   180° symmetry; every run is 2–6 cells long.
 * - Digits are filled at random. While a solver finds two answers, a cell
 *   where they differ is revealed as a given; the candidate needing the
 *   fewest givens is kept, so every puzzle has exactly one answer.
 * - Points: 100 / 250 / 400 by level, plus up to the same again for speed,
 *   minus 10% of the base per hint.
 */
import type { Difficulty } from '../shared/difficulty';

export const SIZE: Record<Difficulty, number> = { easy: 6, normal: 8, hard: 9 };
export const BASE: Record<Difficulty, number> = { easy: 100, normal: 250, hard: 400 };
export const PAR: Record<Difficulty, number> = { easy: 120, normal: 300, hard: 600 };
const MAX_RUN = 6;

export interface Run {
  cells: number[];
  sum: number;
  across: boolean;
  /** The clue cell the sum is written in. */
  clue: number;
}

export interface Puzzle {
  n: number;
  white: boolean[];
  solution: number[];
  runs: Run[];
  /** For each cell, the indices of its across and down runs (-1 if none). */
  runOf: [number, number][];
  /** Cells shown filled in from the start (only where needed for a unique answer). */
  givens: boolean[];
}

/** Runs of white cells in a layout (sums left at 0). */
export function runsOf(n: number, white: boolean[]): Run[] {
  const runs: Run[] = [];
  for (const across of [true, false])
    for (let a = 0; a < n; a++) {
      let cur: number[] = [];
      const flush = () => {
        if (cur.length) {
          const first = cur[0]!;
          runs.push({ cells: cur, sum: 0, across, clue: across ? first - 1 : first - n });
        }
        cur = [];
      };
      for (let b = 0; b < n; b++) {
        const i = across ? a * n + b : b * n + a;
        if (white[i]) cur.push(i);
        else flush();
      }
      flush();
    }
  return runs;
}

/** Random symmetric layout where every run has 2–MAX_RUN cells. */
export function makeLayout(n: number, rng: () => number): boolean[] {
  for (;;) {
    const white = Array.from({ length: n * n }, (_, i) => i >= n && i % n !== 0);
    // Scatter blocks with 180° symmetry (mapped into the playable area).
    const blocks = Math.round((n - 1) * (n - 1) * (0.18 + rng() * 0.08));
    for (let k = 0; k < blocks; k++) {
      const r = 1 + Math.floor(rng() * (n - 1));
      const c = 1 + Math.floor(rng() * (n - 1));
      white[r * n + c] = false;
      white[(n - r) * n + (n - c)] = false;
    }
    // Remove single cells and split long runs, until stable.
    for (let pass = 0; pass < 20; pass++) {
      let changed = false;
      for (const run of runsOf(n, white)) {
        if (run.cells.length === 1) {
          const i = run.cells[0]!;
          white[i] = false;
          white[n * n + n - i] = false;
          changed = true;
        } else if (run.cells.length > MAX_RUN) {
          const i = run.cells[2 + Math.floor(rng() * (run.cells.length - 4))]!;
          white[i] = false;
          const j = (n - Math.floor(i / n)) * n + (n - (i % n));
          if (j >= 0 && j < n * n) white[j] = false;
          changed = true;
        }
      }
      if (!changed) break;
    }
    const runs = runsOf(n, white);
    const ok = runs.every((r) => r.cells.length >= 2 && r.cells.length <= MAX_RUN);
    // Every white cell must be in an across and a down run, and the cells connected.
    const count = white.filter(Boolean).length;
    if (!ok || count < (n - 1) * (n - 1) * 0.55) continue;
    if (!connected(n, white)) continue;
    return white;
  }
}

function connected(n: number, white: boolean[]): boolean {
  const start = white.indexOf(true);
  if (start < 0) return false;
  const seen = new Set([start]);
  const stack = [start];
  while (stack.length) {
    const i = stack.pop()!;
    for (const j of [i - n, i + n, i % n ? i - 1 : -1, (i + 1) % n ? i + 1 : -1])
      if (j >= 0 && j < n * n && white[j] && !seen.has(j)) {
        seen.add(j);
        stack.push(j);
      }
  }
  return seen.size === white.filter(Boolean).length;
}

function indexRuns(n: number, runs: Run[]): [number, number][] {
  const runOf: [number, number][] = Array.from({ length: n * n }, () => [-1, -1]);
  runs.forEach((r, k) => {
    for (const i of r.cells) runOf[i]![r.across ? 0 : 1] = k;
  });
  return runOf;
}

/** Fill digits so no run repeats one (random backtracking). */
function fillDigits(n: number, white: boolean[], runs: Run[], runOf: [number, number][], rng: () => number): number[] | null {
  const cells = white.flatMap((w, i) => (w ? [i] : []));
  const grid = new Array<number>(n * n).fill(0);
  let steps = 0;
  const go = (k: number): boolean => {
    if (k === cells.length) return true;
    if (++steps > 20000) return false;
    const i = cells[k]!;
    const used = new Set<number>();
    for (const r of runOf[i]!) if (r >= 0) for (const j of runs[r]!.cells) if (grid[j]) used.add(grid[j]!);
    const digits = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) => !used.has(d));
    for (let a = digits.length - 1; a > 0; a--) {
      const b = Math.floor(rng() * (a + 1));
      [digits[a], digits[b]] = [digits[b]!, digits[a]!];
    }
    for (const d of digits) {
      grid[i] = d;
      if (go(k + 1)) return true;
    }
    grid[i] = 0;
    return false;
  };
  return go(0) ? grid : null;
}

/** Digit sets (as bitmasks) of `len` distinct digits adding to `sum`. */
const comboCache = new Map<number, number[]>();
export function combos(sum: number, len: number): number[] {
  const key = sum * 16 + len;
  const hit = comboCache.get(key);
  if (hit) return hit;
  const out: number[] = [];
  const walk = (from: number, left: number, s: number, mask: number) => {
    if (!left) {
      if (!s) out.push(mask);
      return;
    }
    for (let d = from; d <= 9 && d <= s; d++) walk(d + 1, left - 1, s - d, mask | (1 << d));
  };
  walk(1, len, sum, 0);
  comboCache.set(key, out);
  return out;
}

export const digitsOf = (mask: number) => [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) => mask & (1 << d));

type Shape = Pick<Puzzle, 'n' | 'white' | 'runs' | 'runOf'> & { givens?: boolean[]; solution?: number[] };

/**
 * Find up to `limit` solutions (given cells fixed). `complete` is false if
 * the search gave up, in which case the answer may not be unique.
 */
export function findSolutions(p: Shape, limit = 2, budget = 30000): { solutions: number[][]; complete: boolean } {
  const { n, white, runs, runOf } = p;
  const grid = new Array<number>(n * n).fill(0);
  if (p.givens && p.solution) p.givens.forEach((g, i) => g && (grid[i] = p.solution![i]!));
  const cells = white.flatMap((w, i) => (w && !grid[i] ? [i] : []));
  const solutions: number[][] = [];
  let steps = 0;
  const candidates = (i: number): number => {
    let mask = 0b1111111110;
    for (const r of runOf[i]!) {
      if (r < 0) continue;
      const run = runs[r]!;
      let used = 0;
      for (const j of run.cells) if (grid[j]) used |= 1 << grid[j]!;
      let ok = 0;
      for (const c of combos(run.sum, run.cells.length)) if ((c & used) === used) ok |= c;
      mask &= ok & ~used;
    }
    return mask;
  };
  const go = () => {
    if (solutions.length >= limit || ++steps > budget) return;
    let best = -1;
    let bestMask = 0;
    let bestCount = 99;
    for (const i of cells) {
      if (grid[i]) continue;
      const m = candidates(i);
      const c = digitsOf(m).length;
      if (!c) return;
      if (c < bestCount) {
        best = i;
        bestMask = m;
        bestCount = c;
        if (c === 1) break;
      }
    }
    if (best < 0) {
      solutions.push([...grid]);
      return;
    }
    for (const d of digitsOf(bestMask)) {
      grid[best] = d;
      go();
      if (solutions.length >= limit || steps > budget) break;
    }
    grid[best] = 0;
  };
  go();
  return { solutions, complete: steps <= budget };
}

export const countSolutions = (p: Shape, limit = 2) => {
  const r = findSolutions(p, limit);
  return r.complete ? r.solutions.length : limit;
};

function generateOne(level: Difficulty, rng: () => number): Puzzle {
  const n = SIZE[level];
  for (;;) {
    const white = makeLayout(n, rng);
    const runs = runsOf(n, white);
    const runOf = indexRuns(n, runs);
    const sol = fillDigits(n, white, runs, runOf, rng);
    if (!sol) continue;
    const withSums = runs.map((r) => ({ ...r, sum: r.cells.reduce((s, i) => s + sol[i]!, 0) }));
    const p: Puzzle = { n, white, solution: sol, runs: withSums, runOf, givens: new Array<boolean>(n * n).fill(false) };
    // Reveal a cell where two answers differ until only one answer is left.
    const cap = Math.ceil(white.filter(Boolean).length * 0.2);
    for (let k = 0; k <= cap; k++) {
      const { solutions, complete } = findSolutions(p);
      if (complete && solutions.length === 1) return p;
      const open = white.flatMap((w, i) => (w && !p.givens[i] ? [i] : []));
      const differ = solutions.length > 1 ? open.filter((i) => solutions[0]![i] !== solutions[1]![i]) : open;
      const pick = differ[Math.floor(rng() * differ.length)];
      if (pick === undefined) break;
      p.givens[pick] = true;
    }
  }
}

/** The best of a few candidates: the one needing the fewest given digits. */
export function generate(level: Difficulty, rng: () => number): Puzzle {
  let best: Puzzle | null = null;
  let fewest = Infinity;
  for (let k = 0; k < 4; k++) {
    const p = generateOne(level, rng);
    const g = p.givens.filter(Boolean).length;
    if (g < fewest) {
      fewest = g;
      best = p;
    }
    if (!g) break;
  }
  return best!;
}

/** Cells breaking a rule: a repeated digit in a run, or a full run with the wrong sum. */
export function conflicts(p: Puzzle, grid: number[]): Set<number> {
  const bad = new Set<number>();
  for (const r of p.runs) {
    const seen = new Map<number, number[]>();
    let s = 0;
    let full = true;
    for (const i of r.cells) {
      const d = grid[i]!;
      if (!d) full = false;
      else {
        s += d;
        seen.set(d, [...(seen.get(d) ?? []), i]);
      }
    }
    for (const list of seen.values()) if (list.length > 1) list.forEach((i) => bad.add(i));
    if (full && s !== r.sum) r.cells.forEach((i) => bad.add(i));
    if (!full && s >= r.sum) r.cells.forEach((i) => grid[i] && bad.add(i));
  }
  return bad;
}

export const solved = (p: Puzzle, grid: number[]) => p.white.every((w, i) => !w || grid[i] === p.solution[i]);

export function points(level: Difficulty, seconds: number, hints: number): number {
  const base = BASE[level];
  const speed = Math.round(base * Math.max(0, 1 - seconds / (PAR[level] * 2)));
  return Math.max(0, base + speed - Math.round(base * 0.1 * hints));
}
