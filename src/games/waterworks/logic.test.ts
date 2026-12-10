import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import { BASE, DOWN, LEFT, RIGHT, SIZE, UP, generate, points, rotate, solved, spanningTree, turnsBetween, wet } from './logic';

describe('waterworks', () => {
  it('rotates shapes clockwise', () => {
    expect(rotate(UP)).toBe(RIGHT);
    expect(rotate(LEFT)).toBe(UP);
    expect(rotate(UP | RIGHT, 2)).toBe(DOWN | LEFT);
    expect(turnsBetween(UP | DOWN, LEFT | RIGHT)).toBe(1);
    expect(turnsBetween(UP | DOWN, UP | DOWN)).toBe(0);
    expect(turnsBetween(UP, UP | DOWN)).toBe(-1);
  });

  it('builds a spanning tree with matching, in-bounds openings', () => {
    const n = 6;
    const t = spanningTree(n, createRng(5));
    const source = 3 * n + 3;
    expect(solved(n, t, source)).toBe(true);
    // A tree on n² tiles has n² − 1 links: count each opening once per pair.
    const openings = t.reduce((s, m) => s + [UP, RIGHT, DOWN, LEFT].filter((b) => m & b).length, 0);
    expect(openings / 2).toBe(n * n - 1);
    expect(t.includes(15)).toBe(false);
  });

  it('follows water only through matching openings', () => {
    // 2×2: source top-left joins right; the right tile turns down but the
    // tile below it points away.
    const tiles = [RIGHT, LEFT | DOWN, RIGHT, LEFT];
    expect([...wet(2, tiles, 0)].sort()).toEqual([0, 1]);
    expect(solved(2, tiles, 0)).toBe(false);
  });

  it('generates scrambled boards that the stored answer solves', () => {
    const rng = createRng(9);
    for (const level of ['easy', 'normal', 'hard'] as const) {
      const b = generate(level, rng);
      expect(b.n).toBe(SIZE[level]);
      expect(solved(b.n, b.tiles, b.source)).toBe(false);
      expect(solved(b.n, b.solution, b.source)).toBe(true);
      b.tiles.forEach((m, i) => expect(turnsBetween(m, b.solution[i]!)).toBeGreaterThanOrEqual(0));
    }
  });

  it('scores turns against par and hints', () => {
    expect(points('easy', 20, 20, 0)).toBe(BASE.easy * 2);
    expect(points('easy', 40, 20, 0)).toBe(BASE.easy * 1.5);
    expect(points('hard', 50, 50, 2)).toBe(BASE.hard * 2 - 80);
  });
});

describe('pipe packs', () => {
  it('every pack level is a fair, fixed board that the answer solves', async () => {
    const { LEVEL_COUNT, generateBoard, levelAt, solved } = await import('./logic');
    for (let k = 0; k < LEVEL_COUNT; k++) {
      const L = levelAt(k);
      const a = generateBoard(L.n, L.gaps, createRng(L.seed));
      const b = generateBoard(L.n, L.gaps, createRng(L.seed));
      expect(a.tiles).toEqual(b.tiles);
      expect(a.holes[a.source]).toBe(false);
      expect(solved(a.n, a.solution, a.source, a.holes)).toBe(true);
      expect(solved(a.n, a.tiles, a.source, a.holes)).toBe(false);
      a.holes.forEach((h, i) => h && expect(a.solution[i]).toBe(0));
      if (k >= 10) expect(a.holes.some(Boolean)).toBe(true);
    }
  });

  it('stars from turns against par, less hints', async () => {
    const { levelStars } = await import('./logic');
    expect(levelStars(10, 10, 0)).toBe(3);
    expect(levelStars(14, 10, 0)).toBe(2);
    expect(levelStars(30, 10, 0)).toBe(1);
    expect(levelStars(10, 10, 1)).toBe(2);
  });
});
