import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import { canSail, cost, cross, everyone, makePuzzle, problem, solve, START, starsFor } from './logic';

const par = (level: number) => makePuzzle(createRng(level), level).par;

describe('ferryman', () => {
  it('knows the classics', () => {
    expect(par(1)).toBe(7); // the wolf, the sheep and the cabbage
    expect(par(10)).toBe(11); // three wizards and three goblins
    expect(par(15)).toBe(17); // 1, 2, 5 and 10 minutes
    expect(par(6)).toBe(9); // two grown-ups and two children
  });

  it('won’t sail without a rower, or overloaded', () => {
    const p = makePuzzle(createRng(1), 1);
    expect(canSail(p, 0b0010)).toBe(false);
    expect(canSail(p, 0b0111)).toBe(false);
    expect(canSail(p, 0b0011)).toBe(true);
    // Taking the wolf first leaves the sheep with the cabbage.
    expect(problem(p, cross(START, 0b0011))).toEqual([2, 3]);
  });

  it('every level can be done in its par, obeying every rule', () => {
    for (let level = 0; level < 34; level++) {
      for (let seed = 0; seed < 3; seed++) {
        const p = makePuzzle(createRng(level * 50 + seed), level);
        let s = START;
        let spent = 0;
        for (const g of solve(p)!.groups) {
          expect(canSail(p, g)).toBe(true);
          s = cross(s, g);
          spent += cost(p, g);
          expect(problem(p, s)).toBeNull();
        }
        expect(s.far, `level ${level}`).toBe(everyone(p));
        expect(spent).toBe(p.par);
        expect(p.par).toBeGreaterThan(2);
      }
    }
  }, 30_000);

  it('stars reward few crossings', () => {
    expect([7, 9, 10, 12].map((n) => starsFor(n, 7))).toEqual([3, 2, 2, 1]);
  });
});
