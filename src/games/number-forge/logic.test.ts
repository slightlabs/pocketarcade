import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import { dailyRng } from '../shared/daily';
import { closest, forge, generatePuzzle, LEVELS, newRound, playForge, restart, roundPoints, solved, undo } from './logic';

describe('number forge logic', () => {
  it('forges whole positive numbers only, larger number first for − and ÷', () => {
    expect(forge(3, '+', 4)?.result).toBe(7);
    expect(forge(3, '−', 10)).toEqual({ a: 10, op: '−', b: 3, result: 7 });
    expect(forge(6, '×', 7)?.result).toBe(42);
    expect(forge(4, '÷', 20)).toEqual({ a: 20, op: '÷', b: 4, result: 5 });
    expect(forge(20, '÷', 3)).toBeNull();
    expect(forge(5, '−', 5)).toBeNull();
  });

  it('generates solvable puzzles in range for every level', () => {
    for (const diff of ['easy', 'normal', 'hard'] as const) {
      const rng = createRng(11);
      for (let k = 0; k < 200; k++) {
        const p = generatePuzzle(rng, diff);
        const lv = LEVELS[diff];
        expect(p.numbers).toHaveLength(lv.small + lv.large);
        expect(p.target).toBeGreaterThanOrEqual(lv.min);
        expect(p.target).toBeLessThanOrEqual(lv.max);
        expect(p.numbers).not.toContain(p.target);
        // Replaying the recipe on the numbers really makes the target.
        const pool = [...p.numbers];
        for (const s of p.solution) {
          for (const v of [s.a, s.b]) {
            const at = pool.indexOf(v);
            expect(at).toBeGreaterThanOrEqual(0);
            pool.splice(at, 1);
          }
          expect(forge(s.a, s.op, s.b)?.result).toBe(s.result);
          pool.push(s.result);
        }
        expect(p.solution[p.solution.length - 1]!.result).toBe(p.target);
      }
    }
  });

  it('gives everyone the same daily puzzles', () => {
    const a = generatePuzzle(dailyRng('2026-12-04', 'number-forge'), 'normal');
    const b = generatePuzzle(dailyRng('2026-12-04', 'number-forge'), 'normal');
    expect(a).toEqual(b);
  });

  it('plays, undoes and restarts a round', () => {
    const r = newRound({ numbers: [2, 3, 4, 5, 6, 25], target: 150, solution: [] });
    expect(playForge(r, 5, '×', 4)?.result).toBe(150);
    expect(r.tiles).toEqual([2, 3, 4, 5, 150, null]);
    expect(solved(r)).toBe(true);
    expect(undo(r)).toBe(true);
    expect(r.tiles).toEqual([2, 3, 4, 5, 6, 25]);
    expect(playForge(r, 0, '÷', 1)).toBeNull();
    expect(playForge(r, 0, '+', 0)).toBeNull();
    playForge(r, 0, '+', 1);
    restart(r);
    expect(r.tiles).toEqual([2, 3, 4, 5, 6, 25]);
    expect(r.history).toHaveLength(0);
  });

  it('remembers the closest number made, and scores by distance', () => {
    const r = newRound({ numbers: [2, 3, 4, 5, 6, 25], target: 140, solution: [] });
    expect(closest(r)).toBe(25);
    playForge(r, 5, '×', 4); // 150
    playForge(r, 4, '−', 0); // 148
    expect(closest(r)).toBe(148);
    expect(roundPoints(140, 140, 'normal')).toBe(100);
    expect(roundPoints(140, 148, 'normal')).toBeGreaterThan(0);
    expect(roundPoints(140, 148, 'normal')).toBeLessThan(70);
    expect(roundPoints(140, 160, 'normal')).toBe(0);
  });
});
