import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import { kindsFor, makeQuestions, points, ROUNDS, starsFor } from './logic';

describe('ballpark', () => {
  it('answers always fit on the slider', () => {
    for (let level = 0; level < 40; level++)
      for (let seed = 0; seed < 10; seed++) {
        const qs = makeQuestions(createRng(level * 40 + seed), level);
        expect(qs).toHaveLength(ROUNDS);
        for (const q of qs) {
          expect(kindsFor(level)).toContain(q.kind);
          expect(q.truth).toBeGreaterThan(0);
          expect(q.truth).toBeLessThanOrEqual(q.max);
          expect(Number.isInteger(q.max)).toBe(true);
        }
      }
  });

  it('narrow is worth more, wrong is worth nothing', () => {
    const q = { truth: 50, max: 100 };
    expect(points(q, 50, 50)).toBe(100);
    expect(points(q, 45, 55)).toBeGreaterThan(points(q, 35, 65));
    expect(points(q, 0, 100)).toBe(5);
    expect(points(q, 51, 60)).toBe(0);
    expect([60, 40, 25, 5].map(starsFor)).toEqual([3, 2, 1, 0]);
  });
});
