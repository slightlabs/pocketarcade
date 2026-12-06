/**
 * Blackout: tapping a light toggles it and its four neighbours. Switch every
 * light off.
 *
 * - Boards are scrambled by pressing random cells on a dark board, so every
 *   puzzle can be solved.
 * - The fewest presses needed (par) is found exactly with linear algebra over
 *   GF(2): pressing a cell twice cancels out, and order doesn't matter.
 * - Points: the level's base, plus up to the same again for matching par,
 *   minus 10% of the base per hint.
 */
import type { Difficulty } from '../shared/difficulty';

export const SIZE: Record<Difficulty, number> = { easy: 4, normal: 5, hard: 6 };
const PRESSES: Record<Difficulty, number> = { easy: 4, normal: 7, hard: 11 };
export const BASE: Record<Difficulty, number> = { easy: 100, normal: 200, hard: 350 };

/** Toggle cell i and its neighbours (in place). */
export function press(n: number, lights: boolean[], i: number): void {
  const r = Math.floor(i / n);
  const c = i % n;
  const flip = (rr: number, cc: number) => {
    if (rr >= 0 && rr < n && cc >= 0 && cc < n) lights[rr * n + cc] = !lights[rr * n + cc];
  };
  flip(r, c);
  flip(r - 1, c);
  flip(r + 1, c);
  flip(r, c - 1);
  flip(r, c + 1);
}

/**
 * The smallest set of presses that turns every light off, or null if none
 * exists. Gaussian elimination, then the free variables are tried in every
 * combination to find the lightest answer.
 */
export function solve(n: number, lights: boolean[]): boolean[] | null {
  const N = n * n;
  // Augmented matrix rows: which presses affect cell i, plus whether it's lit.
  const rows: number[][] = [];
  for (let i = 0; i < N; i++) {
    const row = new Array<number>(N + 1).fill(0);
    const r = Math.floor(i / n);
    const c = i % n;
    for (const [rr, cc] of [
      [r, c],
      [r - 1, c],
      [r + 1, c],
      [r, c - 1],
      [r, c + 1],
    ] as const)
      if (rr >= 0 && rr < n && cc >= 0 && cc < n) row[rr * n + cc] = 1;
    row[N] = lights[i] ? 1 : 0;
    rows.push(row);
  }
  const pivotOf: number[] = [];
  let rank = 0;
  for (let col = 0; col < N; col++) {
    let pr = -1;
    for (let r = rank; r < N; r++)
      if (rows[r]![col]) {
        pr = r;
        break;
      }
    if (pr < 0) continue;
    [rows[rank], rows[pr]] = [rows[pr]!, rows[rank]!];
    for (let r = 0; r < N; r++)
      if (r !== rank && rows[r]![col]) for (let k = col; k <= N; k++) rows[r]![k]! ^= rows[rank]![k]!;
    pivotOf[rank] = col;
    rank++;
  }
  for (let r = rank; r < N; r++) if (rows[r]![N]) return null;
  const pivots = new Set(pivotOf);
  const free = Array.from({ length: N }, (_, k) => k).filter((k) => !pivots.has(k));
  let best: boolean[] | null = null;
  let bestCount = Infinity;
  for (let mask = 0; mask < 1 << free.length; mask++) {
    const x = new Array<boolean>(N).fill(false);
    free.forEach((f, b) => (x[f] = !!(mask & (1 << b))));
    for (let r = 0; r < rank; r++) {
      let v = rows[r]![N]!;
      for (const f of free) if (rows[r]![f] && x[f]) v ^= 1;
      x[pivotOf[r]!] = v === 1;
    }
    const count = x.filter(Boolean).length;
    if (count < bestCount) {
      bestCount = count;
      best = x;
    }
  }
  return best;
}

export interface Board {
  n: number;
  lights: boolean[];
  par: number;
}

export function generate(level: Difficulty, rng: () => number): Board {
  const n = SIZE[level];
  for (;;) {
    const lights = new Array<boolean>(n * n).fill(false);
    const cells = Array.from({ length: n * n }, (_, i) => i);
    for (let k = cells.length - 1; k > 0; k--) {
      const j = Math.floor(rng() * (k + 1));
      [cells[k], cells[j]] = [cells[j]!, cells[k]!];
    }
    for (const i of cells.slice(0, PRESSES[level])) press(n, lights, i);
    const sol = solve(n, lights);
    const par = sol ? sol.filter(Boolean).length : 0;
    // Too easy if a scramble collapses to very few presses.
    if (par >= Math.ceil(PRESSES[level] * 0.6)) return { n, lights, par };
  }
}

export const allOff = (lights: boolean[]) => lights.every((l) => !l);

export function points(level: Difficulty, moves: number, par: number, hints: number): number {
  const base = BASE[level];
  const bonus = moves > 0 ? Math.round(base * Math.min(1, par / moves)) : 0;
  return Math.max(0, base + bonus - Math.round(base * 0.1 * hints));
}
