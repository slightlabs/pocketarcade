import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import { fill, find, group, makeGoal, makes, SLOTS } from './logic';

describe('bubble bonds', () => {
  it('there is always something to pop, and it can be refilled', () => {
    for (let level = 0; level < 34; level++)
      for (let seed = 0; seed < 12; seed++) {
        const rng = createRng(level * 20 + seed);
        const g = makeGoal(rng, level, seed % 2);
        const values = fill(rng, g);
        expect(values).toHaveLength(SLOTS);
        expect(values.every((v) => Number.isInteger(v) && v > 0)).toBe(true);
        const hit = find(g, values)!;
        expect(hit, `level ${level}`).toHaveLength(g.need);
        expect(makes(g, hit.map((k) => values[k]!))).toBe(g.target);
        expect(makes(g, group(rng, g))).toBe(g.target);
      }
  });
});
