import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import { BASE, clueOf, generate, lineDone, lineSolve, points, puzzleFrom, solveLine, solvedBy } from './logic';
import { STRINGS } from './strings';

describe('nonogram', () => {
  it('reads clues from lines', () => {
    expect(clueOf([true, true, false, true, false])).toEqual([2, 1]);
    expect(clueOf([false, false])).toEqual([]);
    expect(clueOf([true, true, true])).toEqual([3]);
  });

  it('deduces overlaps and gaps in a single line', () => {
    // A 4 in 5 cells: the middle three must be filled.
    expect(solveLine([4], [-1, -1, -1, -1, -1])).toEqual([-1, 1, 1, 1, -1]);
    // 2,2 in 5 cells has only one placement.
    expect(solveLine([2, 2], [-1, -1, -1, -1, -1])).toEqual([1, 1, 0, 1, 1]);
    // A known filled cell at the end anchors a 2.
    expect(solveLine([2], [-1, -1, -1, -1, 1])).toEqual([0, 0, 0, 1, 1]);
    // An empty clue clears the line; contradictions return null.
    expect(solveLine([], [-1, -1])).toEqual([0, 0]);
    expect(solveLine([2], [-1, 0, -1, -1])).toEqual([0, 0, 1, 1]);
    expect(solveLine([3], [-1, 0, -1, -1])).toBeNull();
    expect(solveLine([2], [1, 0, 1])).toBeNull();
  });

  it('solves a small picture by line logic', () => {
    // A plus sign.
    const s = [0, 1, 0, 1, 1, 1, 0, 1, 0].map(Boolean);
    const p = puzzleFrom(3, s);
    expect(lineSolve(p.rows, p.cols)).toEqual(s.map(Number));
  });

  it('generates unique, line-solvable puzzles of each size', () => {
    const rng = createRng(4);
    for (const n of [5, 8, 10]) {
      const p = generate(n, rng);
      const solved = lineSolve(p.rows, p.cols)!;
      expect(solved).toEqual(p.solution.map(Number));
      expect(solvedBy(p, solved)).toBe(true);
    }
  });

  it('checks the player’s grid against the clues, ignoring crosses', () => {
    const p = puzzleFrom(3, [1, 1, 0, 0, 1, 0, 0, 1, 1].map(Boolean));
    expect(solvedBy(p, [1, 1, 2, 2, 1, 0, 0, 1, 1])).toBe(true);
    expect(solvedBy(p, [1, 1, 0, 0, 1, 0, 0, 1, 0])).toBe(false);
    expect(lineDone([2], [1, 1, 2])).toBe(true);
  });

  it('scores size, speed and hints', () => {
    expect(points(5, 0, 0)).toBe(BASE[5]! * 2);
    expect(points(5, 1000, 0)).toBe(BASE[5]);
    expect(points(10, 1000, 2)).toBe(BASE[10]! - 80);
  });
});

describe('picture book', () => {
  it('every picture is square, has no blank lines and solves by line logic alone', async () => {
    const { PICTURES, pictureBook } = await import('./pictures');
    const { lineSolve, solvedBy } = await import('./logic');
    expect(PICTURES).toHaveLength(24);
    PICTURES.forEach((pic, k) => {
      const n = pic.art.length;
      expect([5, 8, 10]).toContain(n);
      for (const line of pic.art) expect(line, pic.id).toHaveLength(n);
      const p = pictureBook(k);
      expect(p.rows.every((c) => c.length > 0) && p.cols.every((c) => c.length > 0), pic.id).toBe(true);
      const g = lineSolve(p.rows, p.cols)!;
      expect(g.every((v) => v !== -1), pic.id).toBe(true);
      expect(solvedBy(p, p.solution.map((v) => (v ? 1 : 0)))).toBe(true);
    });
    expect(new Set(PICTURES.map((p) => p.id)).size).toBe(24);
  });

  it('every picture has a name in both languages', async () => {
    const { PICTURES } = await import('./pictures');
    for (const pic of PICTURES) {
      expect(STRINGS.en.names[pic.id]).toBeTruthy();
      expect(STRINGS.es.names[pic.id]).toBeTruthy();
      expect(STRINGS.zh.names[pic.id]).toBeTruthy();
    }
  });
});
