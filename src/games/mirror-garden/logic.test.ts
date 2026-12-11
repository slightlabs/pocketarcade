import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import { makePuzzle, missing, twins } from './logic';

describe('mirror garden', () => {
  it('reflects squares', () => {
    expect(twins(4, 'up', 0)).toEqual([0, 3]);
    expect(twins(4, 'across', 1)).toEqual([1, 13]);
    expect(twins(4, 'both', 0).sort((a, b) => a - b)).toEqual([0, 3, 12, 15]);
    expect(twins(4, 'slant', 4)).toEqual([4, 1]);
    expect(twins(4, 'slant', 5)).toEqual([5]);
  });

  it('gardens match across their mirrors, with something left to plant', () => {
    for (let level = 0; level < 34; level++)
      for (let i = 0; i < 3; i++) {
        const p = makePuzzle(createRng(level * 10 + i), level, i);
        p.whole.forEach((v, c) => twins(p.n, p.mirror, c).forEach((t) => expect(p.whole[t]).toBe(v)));
        expect(missing(p).length, `level ${level}`).toBeGreaterThan(2);
      }
  });
});
