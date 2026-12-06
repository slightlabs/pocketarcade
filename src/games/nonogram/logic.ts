/**
 * Nonograms (picture logic puzzles): fill cells so each row and column shows
 * runs of filled cells matching its clue, in order.
 *
 * - Puzzles are random patterns (mostly mirror-symmetric), kept only if a line-by-line solver can
 *   finish them with no guessing, so each has exactly one answer.
 * - Cells: 0 unknown/empty, 1 filled, 2 marked empty (the player's cross).
 * - Points: 100 / 250 / 400 by size, plus up to the same again for speed,
 *   minus 10% of the base per hint.
 */

export type Clue = number[];

export interface Puzzle {
  n: number;
  solution: boolean[];
  rows: Clue[];
  cols: Clue[];
}

export const BASE: Record<number, number> = { 5: 100, 8: 250, 10: 400 };
/** Seconds within which the full speed bonus is still on offer. */
export const PAR: Record<number, number> = { 5: 30, 8: 120, 10: 240 };

/** Run lengths of filled cells in a line. */
export function clueOf(line: boolean[]): Clue {
  const out: number[] = [];
  let run = 0;
  for (const v of line) {
    if (v) run++;
    else if (run) {
      out.push(run);
      run = 0;
    }
  }
  if (run) out.push(run);
  return out;
}

export const row = <T>(cells: T[], n: number, r: number) => cells.slice(r * n, r * n + n);
export const col = <T>(cells: T[], n: number, c: number) => Array.from({ length: n }, (_, r) => cells[r * n + c]!);

/**
 * Deduce what a line's clue forces, given known cells (-1 unknown, 0 empty,
 * 1 filled). Returns the line with forced cells set, or null if impossible.
 */
export function solveLine(clue: Clue, known: number[]): number[] | null {
  const n = known.length;
  const canFill = new Array<boolean>(n).fill(false);
  const canEmpty = new Array<boolean>(n).fill(false);
  // memo[i][k]: can blocks k.. be placed starting at cell i or later?
  const memo = new Map<number, boolean>();
  const fits = (i: number, k: number): boolean => {
    const key = i * 64 + k;
    const hit = memo.get(key);
    if (hit !== undefined) return hit;
    let ok = false;
    if (k === clue.length) {
      ok = true;
      for (let j = i; j < n; j++) if (known[j] === 1) ok = false;
      if (ok) for (let j = i; j < n; j++) canEmpty[j] = true;
    } else {
      const len = clue[k]!;
      for (let s = i; s + len <= n; s++) {
        // Cells i..s-1 empty, s..s+len-1 filled, s+len empty (if inside).
        let good = true;
        for (let j = i; j < s && good; j++) if (known[j] === 1) good = false;
        if (!good) break; // a filled cell before s can't be skipped
        for (let j = s; j < s + len && good; j++) if (known[j] === 0) good = false;
        if (good && s + len < n && known[s + len] === 1) good = false;
        if (!good) continue;
        const next = Math.min(n, s + len + 1);
        if (fits(next, k + 1)) {
          ok = true;
          for (let j = i; j < s; j++) canEmpty[j] = true;
          for (let j = s; j < s + len; j++) canFill[j] = true;
          if (s + len < n) canEmpty[s + len] = true;
        }
      }
    }
    memo.set(key, ok);
    return ok;
  };
  if (!fits(0, 0)) return null;
  return known.map((v, j) => (v !== -1 ? v : canFill[j] && !canEmpty[j] ? 1 : canEmpty[j] && !canFill[j] ? 0 : -1));
}

/** Solve by repeated line deduction; returns the grid (-1 where unsolved) or null if contradictory. */
export function lineSolve(rows: Clue[], cols: Clue[]): number[] | null {
  const n = rows.length;
  const g = new Array<number>(n * n).fill(-1);
  let changed = true;
  while (changed) {
    changed = false;
    for (let r = 0; r < n; r++) {
      const out = solveLine(rows[r]!, row(g, n, r));
      if (!out) return null;
      out.forEach((v, c) => {
        if (g[r * n + c] !== v) {
          g[r * n + c] = v;
          changed = true;
        }
      });
    }
    for (let c = 0; c < n; c++) {
      const out = solveLine(cols[c]!, col(g, n, c));
      if (!out) return null;
      out.forEach((v, r) => {
        if (g[r * n + c] !== v) {
          g[r * n + c] = v;
          changed = true;
        }
      });
    }
  }
  return g;
}

export function puzzleFrom(n: number, solution: boolean[]): Puzzle {
  return {
    n,
    solution,
    rows: Array.from({ length: n }, (_, r) => clueOf(row(solution, n, r))),
    cols: Array.from({ length: n }, (_, c) => clueOf(col(solution, n, c))),
  };
}

/** A random pattern that line logic alone can solve. */
export function generate(n: number, rng: () => number): Puzzle {
  for (let tries = 0; ; tries++) {
    const density = 0.55 + rng() * 0.1;
    const sol = Array.from({ length: n * n }, () => rng() < density);
    // Most grids are mirrored left to right, so they read as patterns.
    if (rng() < 0.7) for (let r = 0; r < n; r++) for (let c = 0; c < n / 2; c++) sol[r * n + n - 1 - c] = sol[r * n + c]!;
    // No empty lines: they make dull, give-away clues.
    let ok = true;
    for (let k = 0; k < n && ok; k++) if (!row(sol, n, k).some(Boolean) || !col(sol, n, k).some(Boolean)) ok = false;
    if (!ok && tries < 200) continue;
    const p = puzzleFrom(n, sol);
    const solved = lineSolve(p.rows, p.cols);
    if (solved && solved.every((v) => v !== -1)) return p;
  }
}

/** Does the player's grid (1 = filled) satisfy every clue? */
export function solvedBy(p: Puzzle, cells: number[]): boolean {
  const filled = cells.map((v) => v === 1);
  for (let k = 0; k < p.n; k++) {
    if (clueOf(row(filled, p.n, k)).join() !== p.rows[k]!.join()) return false;
    if (clueOf(col(filled, p.n, k)).join() !== p.cols[k]!.join()) return false;
  }
  return true;
}

/** Is a line's clue met by its filled cells? (for dimming clues) */
export const lineDone = (clue: Clue, line: number[]) => clueOf(line.map((v) => v === 1)).join() === clue.join();

export function points(n: number, seconds: number, hints: number): number {
  const base = BASE[n] ?? 100;
  const speed = Math.round(base * Math.max(0, 1 - seconds / (PAR[n]! * 2)));
  return Math.max(0, base + speed - Math.round(base * 0.1 * hints));
}
