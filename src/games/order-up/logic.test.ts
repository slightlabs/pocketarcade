import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import { arrive, bandFor, filling, over, serve, startRun, starsFor } from './logic';

describe('order up', () => {
  it('a perfect memory earns three stars on every level', () => {
    for (let level = 0; level < 34; level++) {
      const r = startRun(createRng(level), level);
      let steps = 0;
      while (!over(r) && steps++ < 99) {
        if (filling(r)) {
          arrive(r);
          continue;
        }
        // The window customer is `back` behind the newest until the queue runs out.
        if (r.arrived < r.orders.length) expect(r.arrived - 1 - r.served).toBe(r.band.back);
        expect(serve(r, { ...r.orders[r.served]! })).toBe(true);
      }
      expect(r.served).toBe(r.orders.length);
      expect(starsFor(r.misses)).toBe(3);
    }
  });

  it('three misses end it', () => {
    const r = startRun(createRng(1), 0);
    arrive(r);
    for (let i = 0; i < 3; i++) serve(r, null);
    expect(over(r)).toBe(true);
    expect(starsFor(r.misses)).toBe(0);
  });

  it('orders stay within the menu', () => {
    for (let level = 0; level < 30; level++) {
      const b = bandFor(level);
      for (const o of startRun(createRng(level + 50), level).orders) {
        expect(o.dish).toBeLessThan(b.dishes);
        expect(o.drink >= 0).toBe(b.drinks);
      }
    }
  });
});
