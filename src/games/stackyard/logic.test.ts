import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import { blocking, empty, lift, load, makePuzzle, solve, starsFor } from './logic';

describe('stackyard', () => {
  it('the ship takes what it can reach, in order', () => {
    expect(load({ stacks: [[3, 1], [2]], next: 1 })).toEqual({ stacks: [[], []], next: 4 });
    expect(load({ stacks: [[1, 3], [2]], next: 1 })).toEqual({ stacks: [[1, 3], [2]], next: 1 });
    expect(blocking({ stacks: [[1, 3], [2]], next: 1 })).toBe(1);
  });

  it('won’t stack too high', () => {
    expect(lift({ stacks: [[1, 4], [2, 3]], next: 1 }, [0, 1], 2)).toBeNull();
    expect(lift({ stacks: [[1, 4], [2, 3]], next: 1 }, [0, 1], 3)).toEqual({ stacks: [[], [2, 3, 4]], next: 2 });
  });

  it('every level can be done in its par', () => {
    for (let level = 0; level < 32; level++) {
      const p = makePuzzle(createRng(level * 5 + 1), level);
      let y = p.yard;
      for (const l of solve(y, p.height)!) y = lift(y, l, p.height)!;
      expect(empty(y), `level ${level}`).toBe(true);
      expect(p.par).toBeGreaterThan(1);
    }
  }, 30_000);

  it('stars reward few lifts', () => {
    expect([8, 11, 12].map((n) => starsFor(n, 8))).toEqual([3, 2, 1]);
  });
});
