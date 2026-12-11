import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import { broken, holds, makePuzzle } from './logic';

describe('sum bridge', () => {
  it('checks sums', () => {
    expect(holds('+', 2, 3, 5)).toBe(true);
    expect(holds('−', 9, 4, 5)).toBe(true);
    expect(holds('×', 3, 4, 12)).toBe(true);
    expect(holds('÷', 20, 5, 4)).toBe(true);
    expect(holds('÷', 0, 0, 4)).toBe(false);
  });

  it('every bridge can be mended from its planks', () => {
    for (let level = 0; level < 34; level++)
      for (let seed = 0; seed < 15; seed++) {
        const p = makePuzzle(createRng(level * 77 + seed), level, seed % 3);
        expect(broken(p, p.cells), `level ${level}`).toEqual([]);
        expect(p.cells.every((v) => Number.isInteger(v) && v > 0)).toBe(true);
        expect(p.blanks.length).toBeGreaterThan(2);
        expect(p.tray.length).toBeLessThan(9);
        const left = [...p.tray];
        for (const c of p.blanks) {
          const k = left.indexOf(p.cells[c]!);
          expect(k).toBeGreaterThanOrEqual(0);
          left.splice(k, 1);
        }
      }
  });
});
