import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import { alike, bandFor, fates, fire, makePuzzle } from './logic';

describe('cloudchamber', () => {
  it('rays behave', () => {
    // One crystal in the middle of a five-by-five box.
    const c = [12];
    expect(fire(5, c, 2)).toBe('in');
    expect(fire(5, c, 0)).toBe(14); // straight down the left column
    // Coming down next to it, the ray turns away: out of the left side, one row above the crystal.
    expect(fire(5, c, 1)).toBe(15 + 3);
    // A crystal on the edge sends back its neighbours.
    expect(fire(5, [1], 0)).toBe('back');
    expect(fire(5, [1], 1)).toBe('in');
    // Between two crystals: straight back.
    expect(fire(5, [11, 13], 2)).toBe('back');
  });

  it('rays work the same both ways', () => {
    for (let seed = 0; seed < 60; seed++) {
      const p = makePuzzle(createRng(seed), seed % 30);
      fates(p.n, p.crystals).forEach((f, port) => {
        if (typeof f === 'number') expect(fire(p.n, p.crystals, f)).toBe(port);
      });
      expect(alike(p.n, p.crystals, p.crystals)).toBe(true);
      expect(p.crystals).toHaveLength(bandFor(seed % 30).crystals);
    }
  });
});
