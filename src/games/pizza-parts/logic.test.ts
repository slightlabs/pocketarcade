import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import { bestCut, CUTS, fits, makeOrder, right, slices } from './logic';

describe('pizza parts', () => {
  it('counts slices', () => {
    expect(slices({ top: 0, parts: [{ n: 1, d: 2 }] }, 8)).toBe(4);
    expect(slices({ top: 0, parts: [{ n: 1, d: 4 }], less: true }, 8)).toBe(6);
    expect(fits({ wishes: [{ top: 0, parts: [{ n: 1, d: 3 }] }], cut: 0 }, 4)).toBe(false);
    expect(right({ wishes: [{ top: 2, parts: [{ n: 1, d: 2 }] }], cut: 4 }, [2, -1, 2, -1])).toBe(true);
  });

  it('every order can be made', () => {
    for (let level = 0; level < 34; level++)
      for (let seed = 0; seed < 20; seed++) {
        const o = makeOrder(createRng(level * 33 + seed), level, seed % 4);
        const cut = bestCut(o);
        expect(CUTS, `level ${level}`).toContain(cut);
        expect(fits(o, cut)).toBe(true);
        const need = o.wishes.map((w) => Math.round(slices(w, cut)));
        expect(Math.min(...need)).toBeGreaterThan(0);
        expect(need.reduce((a, b) => a + b, 0)).toBeLessThanOrEqual(cut);
      }
  });
});
