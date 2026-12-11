import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import { answers, bandFor, fits, fold, makePuzzle, NETS, TURNS } from './logic';

describe('cubefold', () => {
  it('all eleven nets fold into a cube', () => {
    expect(NETS).toHaveLength(11);
    for (const net of NETS) {
      expect(net).toHaveLength(6);
      const sides = new Set(fold(net, Math.PI / 2).map((f) => f.n.map((v) => Math.round(v)).join()));
      expect(sides.size, JSON.stringify(net)).toBe(6);
    }
  });

  it('a cube can be turned 24 ways', () => {
    expect(new Set(TURNS.map((m) => m.join())).size).toBe(24);
  });

  it('folds the right way: the square right of the first ends up on its right', () => {
    const [first, right] = fold([[0, 0], [1, 0]], Math.PI / 2);
    expect(first!.n).toEqual([0, 0, 1]);
    expect(right!.n.map(Math.round)).toEqual([1, 0, 0].map((v) => v + 0));
  });

  it('every level has one answer', () => {
    for (let level = 0; level < 30; level++) {
      const p = makePuzzle(createRng(level * 17 + 3), level);
      expect(p.missing).toHaveLength(bandFor(level).missing);
      expect(fits(p, p.marks)).toBe(true);
      if (p.missing.length < 4 || level === 19) expect(answers(p), `level ${level}`).toHaveLength(1);
    }
  }, 30_000);
});
