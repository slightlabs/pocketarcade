import { describe, expect, it } from 'vitest';
import { allCodes, bandFor, clue, maxGuesses, narrow, starsFor } from './logic';

describe('vaultbreaker', () => {
  it('gives clues', () => {
    expect(clue([0, 1, 2, 3], [0, 2, 1, 4])).toEqual({ exact: 1, near: 2 });
    // A repeated symbol is only counted as often as the code has it.
    expect(clue([1, 1, 2, 2], [1, 2, 3, 3])).toEqual({ exact: 1, near: 1 });
    expect(clue([5, 5], [0, 1])).toEqual({ exact: 0, near: 0 });
  });

  it('lists every code', () => {
    expect(allCodes({ slots: 3, symbols: 4, repeats: false, par: 4 })).toHaveLength(24);
    expect(allCodes({ slots: 4, symbols: 6, repeats: true, par: 5 })).toHaveLength(1296);
  });

  it('a steady player who always guesses a code that fits gets in, usually with stars', () => {
    for (const level of [0, 5, 10, 15, 20]) {
      const b = bandFor(level);
      const all = allCodes(b);
      let threes = 0;
      const tries = 30;
      for (let t = 0; t < tries; t++) {
        const secret = all[(t * 7919) % all.length]!;
        let codes = all;
        let n = 0;
        for (;;) {
          const code = codes[(t * 31 + n) % codes.length]!;
          n++;
          const c = clue(code, secret);
          if (c.exact === b.slots) break;
          codes = narrow(codes, { code, clue: c });
        }
        expect(n).toBeLessThanOrEqual(maxGuesses(b));
        if (starsFor(n, true, b.par) === 3) threes++;
      }
      expect(threes / tries, `level ${level}`).toBeGreaterThan(0.45);
    }
  });
});
