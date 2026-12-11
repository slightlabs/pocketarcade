import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import { bandFor, begin, FIRST, makePuzzle, roll, solve, starsFor, step, type Dir } from './logic';

describe('tumbledie', () => {
  it('rolls like a real die', () => {
    expect(roll(FIRST, 'right').top).toBe(4);
    expect(roll(FIRST, 'up').top).toBe(5);
    for (const d of ['up', 'down', 'left', 'right'] as Dir[]) expect(roll(roll(roll(roll(FIRST, d), d), d), d)).toEqual(FIRST);
    expect(roll(roll(FIRST, 'left'), 'right')).toEqual(FIRST);
    expect(roll(roll(FIRST, 'up'), 'down')).toEqual(FIRST);
  });

  it('every level can be done in its par', () => {
    for (let level = 0; level < 32; level++) {
      const p = makePuzzle(createRng(level * 3 + 11), level);
      let s = begin(p);
      for (const d of solve(p)!) s = step(p, s, d)!;
      expect(s.done).toHaveLength(p.goals.size);
      expect(p.par).toBeGreaterThan(1);
      expect(p.goals.size).toBe(bandFor(level).goals);
    }
  }, 30_000);

  it('stars reward few rolls', () => {
    expect([10, 14, 15].map((n) => starsFor(n, 10))).toEqual([3, 2, 1]);
  });
});
