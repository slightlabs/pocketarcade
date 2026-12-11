import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import { AREA, bandFor, drift, GAP, makeFlies, starsFor } from './logic';

describe('firefly watch', () => {
  it('fireflies stay apart, stay in the meadow and never jump', () => {
    for (const level of [0, 12, 29, 40]) {
      const b = bandFor(level);
      const rng = createRng(level + 1);
      const flies = makeFlies(rng, b.flies, b.speed);
      for (let t = 0; t < b.time; t += 1 / 60) {
        const before = flies.map((f) => ({ ...f }));
        drift(flies, 1 / 60, b.speed, rng);
        flies.forEach((f, i) => {
          expect(Math.hypot(f.x - before[i]!.x, f.y - before[i]!.y)).toBeLessThan(14);
          expect(f.x).toBeGreaterThanOrEqual(AREA.x);
          expect(f.y).toBeLessThanOrEqual(AREA.y + AREA.h);
          for (let j = 0; j < i; j++) expect(Math.hypot(f.x - flies[j]!.x, f.y - flies[j]!.y)).toBeGreaterThan(GAP * 0.6);
        });
      }
    }
  });

  it('gets harder, with always more bystanders than targets to confuse you', () => {
    for (let level = 0; level < 40; level++) {
      const b = bandFor(level);
      expect(b.flies - b.targets).toBeGreaterThanOrEqual(4);
      if (level) expect(b.speed).toBeGreaterThanOrEqual(bandFor(level - 1).speed);
    }
    expect([0, 1, 2, 3, 7].map(starsFor)).toEqual([3, 2, 1, 0, 0]);
  });
});
