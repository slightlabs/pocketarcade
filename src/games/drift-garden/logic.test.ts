import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import { boardFor, cloneBoard, DAILY_SPECS, DIRS, gardenPoints, generateGarden, solve, solved, swipe, type Garden } from './logic';

// 4x4 helper: cell index from (c, r).
const at = (c: number, r: number, n = 4) => r * n + c;

describe('drift garden', () => {
  it('every loose seed slides until something stops it', () => {
    const g: Garden = {
      size: 4,
      rocks: [at(3, 0)],
      pots: [],
      seeds: [
        { cell: at(0, 0), color: 0 },
        { cell: at(1, 0), color: 1 },
        { cell: at(0, 2), color: 2 },
      ],
      par: 0,
    };
    const b = boardFor(g);
    swipe(b, 'right');
    // Row 0: the rock at column 3 stops seed 1 at column 2, and seed 0 stops against it.
    expect(b.seeds.map((s) => s.cell)).toEqual([at(1, 0), at(2, 0), at(3, 2)]);
    expect(swipe(b, 'right')).toEqual([]);
  });

  it('a seed plants in a pot of its own colour and then blocks like a rock', () => {
    const g: Garden = {
      size: 4,
      rocks: [],
      pots: [
        { cell: at(2, 0), color: 0 },
        { cell: at(1, 1), color: 0 },
      ],
      seeds: [
        { cell: at(0, 0), color: 0 },
        { cell: at(0, 1), color: 1 },
      ],
      par: 0,
    };
    const b = boardFor(g);
    const slides = swipe(b, 'right');
    expect(b.seeds[0]).toMatchObject({ cell: at(2, 0), planted: true });
    // Seed 1 is another colour: it passes over the pot at (1,1).
    expect(b.seeds[1]).toMatchObject({ cell: at(3, 1), planted: false });
    expect(slides.find((s) => s.id === 0)?.planted).toBe(true);
    // The flower now blocks: seed 1 moving up stops below it? It is in column 3, so it reaches the top.
    swipe(b, 'up');
    expect(b.seeds[1]!.cell).toBe(at(3, 0));
    swipe(b, 'left');
    expect(b.seeds[1]!.cell).toBe(at(3, 0)); // blocked by the flower at (2,0)
  });

  it('the solver finds the shortest solution, and replaying it solves the garden', () => {
    const g = generateGarden(DAILY_SPECS[1]!, createRng(42));
    const b = boardFor(g);
    const { par, moves } = solve(cloneBoard(b));
    expect(par).toBe(g.par);
    expect(moves).toHaveLength(par);
    for (const d of moves) swipe(b, d);
    expect(solved(b)).toBe(true);
    // No shorter solution exists: nothing within par - 1 swipes.
    expect(solve(boardFor(g), par - 1).par).toBe(-1);
  });

  it('daily gardens are deterministic, solvable and within their par range', { timeout: 60_000 }, () => {
    for (let day = 1; day <= 6; day++) {
      DAILY_SPECS.forEach((spec, i) => {
        const a = generateGarden(spec, createRng(day * 31 + i));
        const b = generateGarden(spec, createRng(day * 31 + i));
        expect(a).toEqual(b);
        expect(a.par).toBeGreaterThanOrEqual(spec.par[0]);
        expect(a.par).toBeLessThanOrEqual(spec.par[1]);
        expect(a.seeds).toHaveLength(spec.seeds);
        const cells = [...a.rocks, ...a.pots.map((p) => p.cell), ...a.seeds.map((s) => s.cell)];
        expect(new Set(cells).size).toBe(cells.length);
      });
    }
  });

  it('a random swiper rarely matches par', () => {
    const rng = createRng(5);
    let atPar = 0;
    for (let k = 0; k < 20; k++) {
      const g = generateGarden(DAILY_SPECS[1]!, createRng(100 + k));
      const b = boardFor(g);
      let n = 0;
      while (!solved(b) && n < 200) {
        swipe(b, DIRS[Math.floor(rng() * 4)]!);
        n++;
      }
      if (solved(b) && n <= g.par) atPar++;
    }
    expect(atPar).toBeLessThan(4);
  });

  it('scores 100 at par, less for extra swipes, never below 25', () => {
    expect(gardenPoints(4, 4)).toBe(100);
    expect(gardenPoints(3, 4)).toBe(100);
    expect(gardenPoints(6, 4)).toBe(70);
    expect(gardenPoints(40, 4)).toBe(25);
  });
});
