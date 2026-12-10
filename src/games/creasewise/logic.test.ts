import { describe, expect, it } from 'vitest';
import { fold, LEVELS, makePuzzle, matches, newCareer, shortest, starsFor, top, unlockedTo, view, type Sheet } from './logic';

const strip = (syms: [number, number][]): Sheet => ({ w: syms.length, h: 1, cells: syms.map(([f, b]) => [{ f, b, up: true }]) });

describe('Creasewise', () => {
  it('a fold flips the moving part over the crease and shows its backs', () => {
    const sh = strip([
      [1, 4],
      [2, 5],
      [3, 6],
    ]);
    const r = fold(sh, { axis: 'v', k: 1, dir: 1 }); // left square over onto the middle
    expect(r.w).toBe(2);
    expect(view(r)).toEqual([4, 3]);
    expect(r.cells[0]).toHaveLength(2);
    const back = fold(sh, { axis: 'v', k: 1, dir: -1 }); // right two squares over onto the left
    expect(back.w).toBe(2);
    // The far square overhangs to the left; the middle square lands on the first one.
    expect(view(back)).toEqual([6, 5]);
    expect(back.cells.map((st) => st.length)).toEqual([1, 2]);
    expect(top(back.cells[1]!)).toBe(5);
  });

  it('folding twice the same way stacks layers in the right order', () => {
    const sh = strip([
      [1, 0],
      [2, 0],
      [3, 0],
      [4, 0],
    ]);
    const a = fold(sh, { axis: 'v', k: 2, dir: 1 }); // left half over the right half
    expect(a.w).toBe(2);
    expect(a.cells.map((s) => s.length)).toEqual([2, 2]);
    const b = fold(a, { axis: 'v', k: 1, dir: 1 });
    expect(b.w).toBe(1);
    expect(b.cells[0]).toHaveLength(4);
  });

  it('an overhanging fold makes the sheet wider on the far side with gaps', () => {
    const sh = strip([
      [1, 1],
      [2, 2],
      [3, 3],
    ]);
    const r = fold(sh, { axis: 'v', k: 2, dir: 1 }); // two squares fold over a single one
    expect(r.w).toBe(2);
    expect(r.cells.map((s) => s.length)).toEqual([2, 1]);
  });

  it('every sheet can be solved by its own folds, in par', () => {
    for (let i = 0; i < LEVELS; i++) {
      const p = makePuzzle(i);
      let sh = p.start;
      for (const fd of p.solution) sh = fold(sh, fd);
      expect(matches(sh, p), `sheet ${i + 1}`).toBe(true);
      expect(p.par).toBe(p.solution.length);
      expect(matches(p.start, p)).toBe(false);
    }
  }, 30000); // generates all thirty sheets; slow under a parallel full run

  it('early sheets have no shortcut shorter than par', () => {
    for (let i = 0; i < 10; i++) {
      const p = makePuzzle(i);
      expect(shortest(p, p.par - 1), `sheet ${i + 1}`).toBeNull();
    }
  }, 30000);

  it('stars and unlocks', () => {
    const p = makePuzzle(3);
    expect(starsFor(p, p.par)).toBe(3);
    expect(starsFor(p, p.par + 2)).toBe(2);
    expect(starsFor(p, p.par + 5)).toBe(1);
    const c = newCareer();
    c.stars[0] = 3;
    expect(unlockedTo(c)).toBe(1);
  });
});
