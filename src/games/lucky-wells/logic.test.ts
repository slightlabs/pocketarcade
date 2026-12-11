import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import { bandFor, botScore, makePuzzle, randomScore, starsFor, wellsAt, worth } from './logic';

describe('lucky wells', () => {
  it('every level has a best well, and playing well beats choosing at random', () => {
    for (let level = 0; level < 34; level++) {
      const rng = createRng(level + 7);
      const p = makePuzzle(rng, level);
      expect(p.wells).toHaveLength(bandFor(level).wells);
      for (const w of p.wells) {
        expect(w.luck).toBeGreaterThan(0);
        expect(w.luck).toBeLessThan(0.9);
      }
      const sorted = p.wells.map(worth).sort((a, b) => b - a);
      expect(sorted[0]! - sorted[1]!).toBeGreaterThan(0.1);
      expect(botScore(rng, p, 30), `level ${level}`).toBeGreaterThan(randomScore(p));
    }
  });

  it('when the rain moves, the best well changes', () => {
    const p = makePuzzle(createRng(3), 26);
    const top = (t: number) => wellsAt(p, t).map(worth).indexOf(Math.max(...wellsAt(p, t).map(worth)));
    expect(top(0)).not.toBe(top(p.buckets - 1));
  });

  it('stars compare you with a sensible player', () => {
    expect([20, 19, 16, 13, 10].map((s) => starsFor(s, 20, 10))).toEqual([3, 3, 2, 1, 0]);
  });
});
