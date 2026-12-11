import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import { randomLatin } from '../shared/iq/latin';
import { makePuzzle, possible, seen, sight, solve } from './logic';

describe('skyline', () => {
  it('counts towers in view', () => {
    expect(seen([1, 2, 3, 4])).toBe(4);
    expect(seen([4, 1, 2, 3])).toBe(1);
    expect(seen([2, 1, 4, 3])).toBe(2);
  });

  it('looks in from each side', () => {
    expect(sight(3, 0)).toEqual([0, 3, 6]);
    expect(sight(3, 3)).toEqual([2, 1, 0]);
    expect(sight(3, 8)).toEqual([8, 5, 2]);
    expect(sight(3, 11)).toEqual([6, 7, 8]);
  });

  it('never rules out a line that can still be finished', () => {
    const rng = createRng(3);
    for (let t = 0; t < 300; t++) {
      const line = randomLatin(rng, 5).slice(0, 5);
      const gaps = line.map((v) => (rng() < 0.5 ? v : 0));
      expect(possible(gaps, seen(line), 5)).toBe(true);
    }
    expect(possible([4, 0, 0, 0], 2, 4)).toBe(false);
    expect(possible([3, 0, 0, 0], 3, 4)).toBe(false);
  });

  it('every level has one answer', () => {
    for (let level = 0; level < 32; level++) {
      const p = makePuzzle(createRng(level * 31 + 7), level);
      expect(solve(p, 200_000), `level ${level}`).toEqual([p.answer]);
    }
  }, 60_000);
});
