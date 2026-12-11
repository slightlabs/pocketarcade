import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import { count, fewest, frontOf, makePuzzle, matches, sideOf, starsFor, type Heights, type Puzzle } from './logic';

describe('blockwright', () => {
  it('reads shadows', () => {
    const h = [[1, 0], [3, 2]];
    expect(frontOf(h)).toEqual([3, 2]);
    expect(sideOf(h)).toEqual([1, 3]);
    expect(count(h)).toBe(6);
  });

  it('agrees with brute force on small models', () => {
    for (let seed = 0; seed < 60; seed++) {
      const rng = createRng(seed);
      const top = seed % 2 === 0;
      const site = [0, 1].map(() => [0, 1, 2].map(() => rng() < 0.8));
      const model: Heights = site.map((r) => r.map((s) => (s ? (top ? 1 : 0) + Math.floor(rng() * (top ? 3 : 4)) : 0)));
      const front = frontOf(model);
      const side = sideOf(model);
      const base: Puzzle = { n: 3, max: 3, front, side, site, top, par: 0, peaks: [] };
      let best = Infinity;
      for (let k = 0; k < 4 ** 6; k++) {
        const h = [0, 1].map((y) => [0, 1, 2].map((x) => Math.floor(k / 4 ** (y * 3 + x)) % 4));
        if (matches(base, h)) best = Math.min(best, count(h));
      }
      expect(fewest(front, side, site, top).par).toBe(best);
    }
  });

  it('every level can be done in par', () => {
    for (let level = 0; level < 32; level++) {
      for (let seed = 0; seed < 10; seed++) {
        const p = makePuzzle(createRng(level * 77 + seed), level);
        const h: Heights = p.site.map((r) => r.map((s) => (s && p.top ? 1 : 0)));
        for (const q of p.peaks) h[q.y]![q.x] = q.h;
        expect(matches(p, h)).toBe(true);
        expect(count(h)).toBe(p.par);
      }
    }
  });

  it('stars reward few blocks', () => {
    expect([10, 11, 12, 13].map((n) => starsFor(n, 10))).toEqual([3, 2, 2, 1]);
  });
});
