import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import { BASE, connected, counts, crossingsFor, edgesFor, generate, points, solve, solvedBy, type Island } from './logic';

describe('bridges', () => {
  it('finds neighbouring islands and crossing pairs', () => {
    // A plus: islands left/right on row 2 and top/bottom on column 2, none in the middle.
    const islands: Island[] = [
      { r: 2, c: 0, need: 1 },
      { r: 2, c: 4, need: 1 },
      { r: 0, c: 2, need: 1 },
      { r: 4, c: 2, need: 1 },
    ];
    const edges = edgesFor(5, islands);
    expect(edges).toEqual([
      { a: 0, b: 1, horizontal: true },
      { a: 2, b: 3, horizontal: false },
    ]);
    expect(crossingsFor(islands, edges)).toEqual([[0, 1]]);
    // Two separate pairs can't join without crossing: no answer.
    expect(solve({ islands, edges, crossings: crossingsFor(islands, edges) }).solutions).toEqual([]);
  });

  it('solves a small ring uniquely', () => {
    // Square of four islands, each needing 2: one bridge on every side,
    // or doubles on two opposite sides (which isn't connected).
    const islands: Island[] = [
      { r: 0, c: 0, need: 2 },
      { r: 0, c: 3, need: 2 },
      { r: 3, c: 0, need: 2 },
      { r: 3, c: 3, need: 2 },
    ];
    const edges = edgesFor(4, islands);
    const res = solve({ islands, edges, crossings: [] });
    expect(res.solutions).toEqual([[1, 1, 1, 1]]);
    expect(connected(4, edges, [2, 0, 0, 2])).toBe(false);
  });

  it('generates connected, uniquely solvable puzzles', () => {
    const rng = createRng(12);
    for (const level of ['easy', 'normal', 'hard'] as const) {
      const p = generate(level, rng);
      const res = solve(p);
      expect(res.complete).toBe(true);
      expect(res.solutions).toEqual([p.solution]);
      expect(solvedBy(p, p.solution)).toBe(true);
      expect(p.islands.every((s) => s.need >= 1 && s.need <= 8)).toBe(true);
    }
  });

  it('checks the player’s bridges', () => {
    const p = generate('easy', createRng(3));
    const none = p.edges.map(() => 0);
    expect(solvedBy(p, none)).toBe(false);
    expect(counts(p, p.solution)).toEqual(p.islands.map((s) => s.need));
  });

  it('scores level, speed and hints', () => {
    expect(points('easy', 0, 0)).toBe(BASE.easy * 2);
    expect(points('normal', 99999, 2)).toBe(BASE.normal - 50);
  });
});
