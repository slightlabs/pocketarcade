import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import { BASE, SIZE, combos, conflicts, countSolutions, digitsOf, generate, points, runsOf, solved } from './logic';

describe('kakuro', () => {
  it('lists digit combinations for a sum', () => {
    expect(combos(3, 2).map(digitsOf)).toEqual([[1, 2]]);
    expect(combos(17, 2).map(digitsOf)).toEqual([[8, 9]]);
    expect(combos(10, 2).map(digitsOf)).toEqual([
      [1, 9],
      [2, 8],
      [3, 7],
      [4, 6],
    ]);
    expect(combos(45, 9)).toHaveLength(1);
    expect(combos(2, 2)).toEqual([]);
  });

  it('finds runs and their clue cells', () => {
    // 3×3 with clue row/column: a 2×2 white block.
    const white = [false, false, false, false, true, true, false, true, true];
    const runs = runsOf(3, white);
    expect(runs.map((r) => [r.across, r.cells, r.clue])).toEqual([
      [true, [4, 5], 3],
      [true, [7, 8], 6],
      [false, [4, 7], 1],
      [false, [5, 8], 2],
    ]);
  });

  it('counts solutions: a 2×2 block with ambiguous sums has two', () => {
    const n = 3;
    const white = [false, false, false, false, true, true, false, true, true];
    const runs = runsOf(n, white).map((r) => ({ ...r, sum: 3 }));
    const runOf: [number, number][] = Array.from({ length: 9 }, () => [-1, -1]);
    runs.forEach((r, k) => r.cells.forEach((i) => (runOf[i]![r.across ? 0 : 1] = k)));
    // Every run is 1+2: the grid can be 1 2 / 2 1 or 2 1 / 1 2.
    expect(countSolutions({ n, white, runs, runOf })).toBe(2);
  });

  it('generates unique puzzles whose runs are 2–6 long', () => {
    const rng = createRng(6);
    for (const level of ['easy', 'normal', 'hard'] as const) {
      const p = generate(level, rng);
      expect(p.n).toBe(SIZE[level]);
      expect(countSolutions(p, 2)).toBe(1);
      // Givens, if any, are few.
      expect(p.givens.filter(Boolean).length).toBeLessThanOrEqual(Math.ceil(p.white.filter(Boolean).length * 0.2));
      for (const r of p.runs) {
        expect(r.cells.length).toBeGreaterThanOrEqual(2);
        expect(r.cells.length).toBeLessThanOrEqual(6);
        const ds = r.cells.map((i) => p.solution[i]!);
        expect(new Set(ds).size).toBe(ds.length);
        expect(ds.reduce((a, b) => a + b, 0)).toBe(r.sum);
      }
      expect(solved(p, p.solution)).toBe(true);
    }
  });

  it('flags repeats and wrong sums', () => {
    const p = generate('easy', createRng(2));
    const grid = [...p.solution];
    expect(conflicts(p, grid).size).toBe(0);
    const run = p.runs[0]!;
    grid[run.cells[1]!] = grid[run.cells[0]!]!;
    const bad = conflicts(p, grid);
    expect(bad.has(run.cells[0]!) && bad.has(run.cells[1]!)).toBe(true);
    expect(solved(p, grid)).toBe(false);
  });

  it('scores level, speed and hints', () => {
    expect(points('easy', 0, 0)).toBe(BASE.easy * 2);
    expect(points('hard', 99999, 1)).toBe(BASE.hard - 40);
  });
});
