import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import { makePuzzle, makes, result, solve } from './logic';

describe('cagework', () => {
  it('does the sums either way round', () => {
    expect(result('−', [2, 5])).toBe(3);
    expect(result('÷', [2, 6])).toBe(3);
    expect(result('×', [2, 3, 4])).toBe(24);
    expect(makes({ cells: [0, 1], target: 6, op: '+', hidden: true }, [2, 3])).toBe(true);
    expect(makes({ cells: [0, 1], target: 6, op: '+', hidden: false }, [2, 3])).toBe(false);
  });

  it('every level has one answer, with every square in one cage', () => {
    for (let level = 0; level < 32; level++) {
      for (let seed = 0; seed < 3; seed++) {
        const p = makePuzzle(createRng(level * 131 + seed), level);
        expect(p.cages.flatMap((c) => c.cells).sort((a, b) => a - b)).toEqual(p.answer.map((_, i) => i));
        for (const c of p.cages) expect(makes(c, c.cells.map((i) => p.answer[i]!))).toBe(true);
        expect(solve(p, 100_000), `level ${level}`).toEqual([p.answer]);
        expect(p.cages.filter((c) => !c.op).length).toBeLessThanOrEqual(p.n + 1);
      }
    }
  }, 60_000);
});
