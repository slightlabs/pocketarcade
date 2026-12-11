import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import { area, bandFor, between, full, good, makePuzzle, overlap } from './logic';

describe('field day', () => {
  it('draws a rectangle from any two corners', () => {
    expect(between(5, 7, 16)).toEqual({ x: 1, y: 1, w: 2, h: 3 });
    expect(between(5, 16, 7)).toEqual({ x: 1, y: 1, w: 2, h: 3 });
  });

  it('every farm can be fenced, one sign to a field', () => {
    for (let level = 0; level < 32; level++)
      for (let seed = 0; seed < 5; seed++) {
        const p = makePuzzle(createRng(level * 9 + seed), level);
        expect(p.answer.every((r) => good(p, r) && area(r) > 1 && area(r) <= bandFor(level).most)).toBe(true);
        expect(full(p, p.answer)).toBe(true);
        p.answer.forEach((a, i) => p.answer.slice(0, i).forEach((b) => expect(overlap(a, b)).toBe(false)));
      }
  });
});
