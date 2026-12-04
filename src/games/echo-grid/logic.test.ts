import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import { createRun, expected, isReversedRound, LEVELS, LIVES, makePath, nextRound, tap } from './logic';

describe('echo grid', () => {
  it('makes paths that never repeat a cell back to back', () => {
    const rng = createRng(3);
    for (let k = 0; k < 200; k++) {
      const p = makePath(rng, 3, 9);
      expect(p).toHaveLength(9);
      p.forEach((c, i) => {
        expect(c).toBeGreaterThanOrEqual(0);
        expect(c).toBeLessThan(9);
        if (i) expect(c).not.toBe(p[i - 1]);
        if (i > 1) expect(c).not.toBe(p[i - 2]);
      });
    }
  });

  it('grows the path after a pass and scores its length', () => {
    const rng = createRng(1);
    const run = createRun(rng, 'normal');
    expect(run.length).toBe(LEVELS.normal.start);
    const path = [...run.path];
    for (let i = 0; i < path.length - 1; i++) expect(tap(run, path[i]!)).toBe('ok');
    expect(tap(run, path.at(-1)!)).toBe('round');
    expect(run.score).toBe(30);
    expect(run.longest).toBe(3);
    nextRound(run, rng, true);
    expect(run.path).toHaveLength(4);
    expect(run.done).toBe(0);
  });

  it('two slips end the game; a slip keeps the length', () => {
    const rng = createRng(2);
    const run = createRun(rng, 'easy');
    const wrong = (run.path[0]! + 1) % 9;
    expect(tap(run, wrong)).toBe('slip');
    expect(run.lives).toBe(LIVES - 1);
    nextRound(run, rng, false);
    expect(run.path).toHaveLength(LEVELS.easy.start);
    expect(tap(run, (run.path[0]! + 1) % 9)).toBe('over');
    expect(run.over).toBe(true);
  });

  it('on Hard, every third round is tapped back in reverse, for extra points', () => {
    expect([0, 1, 2, 3, 4, 5].map((r) => isReversedRound(LEVELS.hard, r))).toEqual([false, false, true, false, false, true]);
    expect(isReversedRound(LEVELS.normal, 2)).toBe(false);
    const rng = createRng(4);
    const run = createRun(rng, 'hard');
    for (let r = 0; r < 2; r++) {
      for (const c of [...run.path]) tap(run, c);
      nextRound(run, rng, true);
    }
    expect(run.reversed).toBe(true);
    expect(expected(run)).toBe(run.path.at(-1));
    const before = run.score;
    for (const c of [...run.path].reverse()) tap(run, c);
    expect(run.score - before).toBe(run.length * 15);
    expect(run.backPassed).toBe(1);
  });
});
