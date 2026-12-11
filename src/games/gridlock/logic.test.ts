import { describe, expect, it } from 'vitest';
import { EXIT_ROW, parse, range, solve, starsFor } from './logic';
import { YARDS, yardFor } from './yards';

describe('gridlock', () => {
  it('reads a yard and slides cars', () => {
    const y = parse('......' + '..B...' + 'AAB...' + '......' + '......' + '......');
    expect(y.cars).toHaveLength(2);
    expect(range(y.cars, y.pos, 0)).toEqual([0, 0]);
    expect(range(y.cars, y.pos, 1)).toEqual([0, 4]);
    expect(solve(y.cars, y.pos)).toHaveLength(2);
  });

  it('every yard is solved in exactly its par, and they get harder', () => {
    YARDS.forEach(([par, s], i) => {
      const y = parse(s);
      expect(y.cars[0]).toEqual({ across: true, lane: EXIT_ROW, len: 2 });
      expect(solve(y.cars, y.pos)).toHaveLength(par);
      if (i) expect(par).toBeGreaterThanOrEqual(YARDS[i - 1]![0]);
    });
    expect(new Set(YARDS.map((y) => y[1])).size).toBe(YARDS.length);
  }, 60_000);

  it('levels past the last still have a yard', () => {
    expect(yardFor(99, () => 0.9).par).toBeGreaterThan(13);
  });

  it('stars reward few moves', () => {
    expect([10, 14, 15].map((n) => starsFor(n, 10))).toEqual([3, 2, 1]);
  });
});
