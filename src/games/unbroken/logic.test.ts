import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import { bandFor, drawn, finished, makePuzzle, starsFor, type Puzzle } from './logic';

describe('unbroken', () => {
  it('keeps to the rules of the lines', () => {
    const p: Puzzle = { cols: 3, rows: 1, edges: [{ a: 0, b: 1, times: 2, oneWay: false }, { a: 0, b: 2, times: 1, oneWay: true }], answer: [0, 1, 0, 2] };
    expect(finished(p, [0, 1, 0, 2])).toBe(true);
    expect(finished(p, [0, 1, 0])).toBe(false);
    expect(drawn(p, [2, 0])).toBeNull();
    expect(drawn(p, [0, 1, 0, 1])).toBeNull();
  });

  it('every level can be drawn in one stroke', () => {
    for (let level = 0; level < 34; level++)
      for (let seed = 0; seed < 8; seed++) {
        const p = makePuzzle(createRng(level * 91 + seed), level);
        expect(finished(p, p.answer), `level ${level}`).toBe(true);
        expect(p.answer).toHaveLength(bandFor(level).length + 1);
      }
    expect([0, 1, 2, 3].map(starsFor)).toEqual([3, 2, 2, 1]);
  });
});
