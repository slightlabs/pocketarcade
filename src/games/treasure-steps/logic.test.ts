import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import { go, makePuzzle, MAX_STEPS, solve } from './logic';

describe('treasure steps', () => {
  it('walks, turns and bumps', () => {
    const p = { rocks: new Set([2]) };
    expect(go(p, { x: 0, y: 0, dir: 0 }, 'F2')!.at(-1)).toEqual({ x: 0, y: 2, dir: 0 });
    expect(go(p, { x: 0, y: 0, dir: 0 }, 'L')).toEqual([{ x: 0, y: 0, dir: 3 }]);
    expect(go(p, { x: 0, y: 0, dir: 1 }, 'F2')).toBeNull();
    expect(go(p, { x: 0, y: 0, dir: 0 }, 'W')).toBeNull();
  });

  it('every treasure can be reached', () => {
    for (let level = 0; level < 34; level++)
      for (let i = 0; i < 4; i++) {
        const p = makePuzzle(createRng(level * 9 + i), level, i);
        if (p.mode === 'spot') continue;
        expect(solve(p)).toHaveLength(p.par);
        expect(p.par).toBeLessThan(MAX_STEPS);
        expect(p.par).toBeGreaterThan(0);
      }
  });
});
