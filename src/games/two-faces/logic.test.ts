import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import { fits, holds, makePuzzle, solutions, starsFor, worlds, type Kind } from './logic';
import { STRINGS } from './strings';

describe('two faces', () => {
  it('weighs claims', () => {
    const w: Kind[] = ['true', 'liar', 'liar'];
    expect(holds({ k: 'is', a: 1, v: 'liar' }, w)).toBe(true);
    expect(holds({ k: 'exactly', n: 1 }, w)).toBe(false);
    // A liar would claim that another liar tells the truth.
    expect(holds({ k: 'would', a: 1, b: 2, v: 'true' }, w)).toBe(true);
    expect(holds({ k: 'would', a: 0, b: 2, v: 'true' }, w)).toBe(false);
  });

  it('solves the classic: "we are both liars"', () => {
    const p = { n: 2, trickster: false, claims: [{ k: 'both', a: 0, b: 1 } as const, { k: 'is', a: 0, v: 'liar' } as const] };
    expect(solutions(p)).toEqual([['liar', 'true']]);
  });

  it('counts worlds', () => {
    expect(worlds(3, false)).toHaveLength(8);
    expect(worlds(3, true)).toHaveLength(12);
  });

  it('every puzzle has exactly one answer', () => {
    for (let level = 0; level < 32; level++) {
      for (let seed = 0; seed < 10; seed++) {
        const p = makePuzzle(createRng(level * 999 + seed), level);
        expect(solutions(p)).toEqual([p.answer]);
        p.claims.forEach((c, i) => {
          expect(fits(i, p, p.answer)).toBe(true);
          for (const S of [STRINGS.en, STRINGS.es, STRINGS.zh]) expect(S.say(c, i)).not.toMatch(/undefined/);
        });
      }
    }
  });

  it('three wrong checks end it', () => {
    expect([0, 1, 2, 3].map(starsFor)).toEqual([3, 2, 1, 0]);
  });
});
