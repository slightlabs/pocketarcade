import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import { each, makePuzzle, rest } from './logic';

describe('fair shares', () => {
  it('always has enough for everyone', () => {
    for (let level = 0; level < 34; level++)
      for (let seed = 0; seed < 16; seed++) {
        const p = makePuzzle(createRng(level * 20 + seed), level, seed % 4);
        expect(each(p)).toBeGreaterThan(1);
        expect(each(p) * p.by + rest(p)).toBe(p.treats);
        expect(p.treats).toBeLessThan(70);
        if (level < 6) expect(rest(p)).toBe(0);
        if (p.mode === 'bags') expect(level).toBeGreaterThan(13);
      }
  });
});
