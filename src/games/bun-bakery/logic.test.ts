import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import { digits, makeOrder, neat, open, pack, total, wanted } from './logic';

describe('bun bakery', () => {
  it('opens and packs without losing a bun', () => {
    expect(open([0, 5, 2], 1)).toEqual([0, 4, 12]);
    expect(open([1, 0, 0], 1)).toBeNull();
    expect(pack([0, 4, 12], 2)).toEqual([0, 5, 2]);
    expect(total([2, 0, 13])).toBe(213);
    expect(digits(407)).toEqual([4, 0, 7]);
    expect(neat([0, 4, 12], 2)).toBe(false);
  });

  it('orders are sensible, and taking away needs something opened', () => {
    for (let level = 0; level < 34; level++)
      for (let seed = 0; seed < 20; seed++) {
        const o = makeOrder(createRng(level * 51 + seed), level, seed % 3);
        expect(wanted(o)).toBeGreaterThan(0);
        expect(wanted(o)).toBeLessThan(10 ** o.places);
        if (!o.shelf) continue;
        expect(total(o.shelf)).toBeGreaterThan(wanted(o));
        expect(digits(wanted(o)).some((d, k) => d > o.shelf![k]!)).toBe(true);
      }
  });
});
