import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import { BASE, DESIGNS, complete, numbers, pickDesign, points } from './logic';

describe('colour by number', () => {
  it('has square designs that only use listed colours', () => {
    for (const [size, list] of Object.entries(DESIGNS)) {
      const n = size === 'small' ? 10 : 14;
      for (const d of list) {
        expect(d.rows, d.id).toHaveLength(n);
        for (const row of d.rows) expect(row, d.id).toHaveLength(n);
        const letters = new Set(d.palette.map(([ch]) => ch));
        expect(letters.size).toBe(d.palette.length);
        for (const ch of d.rows.join('')) expect(letters.has(ch), `${d.id}: ${ch}`).toBe(true);
        // Every listed colour is used, so no swatch is a trap.
        for (const ch of letters) expect(d.rows.join('').includes(ch), `${d.id} uses ${ch}`).toBe(true);
        expect(d.palette.length).toBeLessThanOrEqual(9);
      }
    }
  });

  it('numbers cells in palette order', () => {
    const heart = DESIGNS.small[0]!;
    const nums = numbers(heart);
    expect(nums).toHaveLength(100);
    expect(nums[0]).toBe(1);
    expect(nums[1]).toBe(2);
    expect(nums[12]).toBe(3);
    expect(nums.every((v) => v >= 1 && v <= 3)).toBe(true);
  });

  it('picks a different design from the last one', () => {
    const rng = createRng(1);
    for (let k = 0; k < 20; k++) expect(pickDesign('big', rng, 'cat').id).not.toBe('cat');
  });

  it('checks completion and scores slips', () => {
    const t = [1, 2, 2, 1];
    expect(complete(t, [1, 2, 2, 0])).toBe(false);
    expect(complete(t, [1, 2, 2, 1])).toBe(true);
    expect(points('small', 0)).toBe(BASE.small * 2);
    expect(points('big', 3)).toBe(BASE.big * 2 - 36);
    expect(points('small', 50)).toBe(BASE.small);
  });
});
