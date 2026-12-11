import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import { bandFor, deck, isTriad, makePairs, makeTable, sameCard, third, triads } from './logic';

describe('triad', () => {
  it('knows a triad', () => {
    expect(isTriad([0, 0, 0, 0], [1, 1, 1, 1], [2, 2, 2, 2])).toBe(true);
    expect(isTriad([0, 1, 0, 0], [1, 1, 0, 0], [2, 1, 0, 0])).toBe(true);
    expect(isTriad([0, 0, 0, 0], [0, 1, 0, 0], [1, 2, 0, 0])).toBe(false);
  });

  it('any two cards have exactly one third', () => {
    const all = deck(3);
    expect(all).toHaveLength(27);
    for (const a of all) for (const b of all) if (!sameCard(a, b)) expect(all.filter((c) => isTriad(a, b, c)).map(String)).toEqual([String(third(a, b))]);
  });

  it('every table holds the promised number of triads', () => {
    for (let level = 0; level < 40; level++) {
      const b = bandFor(level);
      const rng = createRng(level);
      if (b.mode === 'find') expect(triads(makeTable(rng, b)), `level ${level}`).toHaveLength(b.triads);
      else for (const [x, y] of makePairs(rng, b)) expect(sameCard(x, y)).toBe(false);
    }
  });
});
