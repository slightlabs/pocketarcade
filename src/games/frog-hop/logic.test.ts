import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import { bandFor, canLand, makePuzzle, solve } from './logic';

describe('frog hop', () => {
  it('finds the fewest hops', () => {
    expect(solve({ from: 8, to: 31, max: 100, hops: [-1, 1, 10], crocs: [] })).toHaveLength(5);
    expect(solve({ from: 0, to: 2, max: 20, hops: [1], crocs: [1] })).toBeNull();
  });

  it('every puzzle can be done, missing the crocodiles', () => {
    for (let level = 0; level < 32; level++)
      for (let seed = 0; seed < 6; seed++) {
        const p = makePuzzle(createRng(level * 20 + seed), level);
        const path = solve(p)!;
        let at = p.from;
        for (const h of path) {
          expect(p.hops).toContain(h);
          at += h;
          expect(canLand(p, at)).toBe(true);
        }
        expect(at).toBe(p.to);
        expect(path).toHaveLength(p.par);
        expect(p.par, `level ${level}`).toBeLessThanOrEqual(bandFor(level).par[1] + 1);
      }
  });
});
