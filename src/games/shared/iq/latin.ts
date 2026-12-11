import { shuffle } from './rules';

/** Latin squares: an n×n grid where every row and column holds 1 to n once each. */

export function randomLatin(rng: () => number, n: number): number[] {
  const rows = shuffle(rng, Array.from({ length: n }, (_, i) => i));
  const cols = shuffle(rng, rows);
  const syms = shuffle(rng, rows);
  return Array.from({ length: n * n }, (_, i) => syms[(rows[Math.floor(i / n)]! + cols[i % n]!) % n]! + 1);
}

/**
 * Solutions of a partly filled grid (0 = empty), up to two. `ok(grid, i)` says whether the extra
 * rules still allow what was just put in cell i. Returns null if the search took too long to say.
 */
export function solveLatin(n: number, start: number[], ok: (grid: number[], i: number) => boolean, budget = 20_000): number[][] | null {
  const grid = [...start];
  const row = new Array<number>(n).fill(0);
  const col = new Array<number>(n).fill(0);
  grid.forEach((v, i) => {
    if (!v) return;
    row[Math.floor(i / n)]! |= 1 << v;
    col[i % n]! |= 1 << v;
  });
  const out: number[][] = [];
  let nodes = 0;
  const go = (): boolean => {
    if (++nodes > budget) return false;
    // The empty cell with the fewest choices.
    let best = -1;
    let least = 99;
    for (let i = 0; i < grid.length; i++) {
      if (grid[i]) continue;
      const used = row[Math.floor(i / n)]! | col[i % n]!;
      let c = 0;
      for (let v = 1; v <= n; v++) if (!(used & (1 << v))) c++;
      if (c < least) {
        least = c;
        best = i;
      }
    }
    if (best < 0) {
      out.push([...grid]);
      return out.length < 2;
    }
    const r = Math.floor(best / n);
    const c = best % n;
    const used = row[r]! | col[c]!;
    for (let v = 1; v <= n; v++) {
      const bit = 1 << v;
      if (used & bit) continue;
      grid[best] = v;
      row[r]! |= bit;
      col[c]! |= bit;
      const go_on = !ok(grid, best) || go();
      row[r]! &= ~bit;
      col[c]! &= ~bit;
      grid[best] = 0;
      if (!go_on) return false;
    }
    return true;
  };
  go();
  return nodes > budget ? null : out;
}
