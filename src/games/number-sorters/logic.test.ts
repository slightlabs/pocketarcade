import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import { fits, makePuzzle, same, where } from './logic';

describe('number sorters', () => {
  it('knows the rules', () => {
    expect(fits({ kind: 'odd' }, 7)).toBe(true);
    expect(fits({ kind: 'over', n: 10 }, 10)).toBe(false);
    expect(fits({ kind: 'times', n: 4 }, 12)).toBe(true);
    expect(fits({ kind: 'ends', n: 7 }, 47)).toBe(true);
    expect(where([{ kind: 'even' }, { kind: 'times', n: 5 }], 10)).toBe(3);
  });

  it('every part of the hoops is used, and only one secret rule fits', () => {
    for (let level = 0; level < 34; level++)
      for (let i = 0; i < 3; i++)
        for (let seed = 0; seed < 6; seed++) {
          const p = makePuzzle(createRng(level * 99 + seed), level, i);
          expect(new Set(p.numbers).size).toBe(p.numbers.length);
          if (p.mode === 'sort') expect(new Set(p.numbers.map((v) => where(p.rules, v))).size).toBe(1 << p.rules.length);
          else {
            expect(p.options).toHaveLength(4);
            const good = p.options.filter((r) => p.numbers.every((v) => fits(r, v) === fits(p.rules[0]!, v)));
            expect(good).toHaveLength(1);
            expect(same(good[0]!, p.rules[0]!)).toBe(true);
          }
        }
  });
});
