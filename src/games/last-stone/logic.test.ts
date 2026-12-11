import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import { makeGame, moves, play, reply, winning, winningMove, type Rule } from './logic';

const any: Rule = { takes: null, lastLoses: false, idea: 'nim' };

describe('last stone', () => {
  it('knows Nim: lost exactly when the piles XOR to zero', () => {
    for (let a = 0; a < 7; a++) for (let b = 0; b < 7; b++) for (let c = 0; c < 7; c++) expect(winning([a, b, c], any)).toBe((a ^ b ^ c) !== 0);
  });

  it('knows take-one-to-three', () => {
    const r: Rule = { takes: [1, 2, 3], lastLoses: false, idea: 'cycle' };
    for (let n = 1; n < 20; n++) expect(winning([n], r)).toBe(n % 4 !== 0);
  });

  it('knows last-loses', () => {
    const r: Rule = { takes: null, lastLoses: true, idea: 'misere' };
    expect(winning([1], r)).toBe(false);
    expect(winning([1, 1], r)).toBe(true);
    expect(winning([2, 2], r)).toBe(false);
  });

  it('perfect play beats the computer from every starting position', () => {
    for (let level = 0; level < 32; level++) {
      for (let seed = 0; seed < 12; seed++) {
        const rng = createRng(level * 100 + seed);
        const { piles: start, rule } = makeGame(rng, level);
        let piles = start;
        let you = true;
        while (moves(piles, rule).length) {
          const m = you ? winningMove(piles, rule) : reply(piles, rule, rng);
          expect(m).not.toBeNull();
          piles = play(piles, m!);
          you = !you;
        }
        // `you` is now whoever could not move; the other took the last stone.
        expect(you).toBe(rule.lastLoses);
      }
    }
  });
});
