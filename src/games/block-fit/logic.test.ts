import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import { canPlace, createFitState, fitsAnywhere, place, SHAPES, SIZE, wouldClear, type FitState } from './logic';

const DOT = SHAPES.findIndex((s) => s.cells.length === 1);
const BAR4 = SHAPES.findIndex((s) => s.cells.length === 4 && s.cells.every(([, y]) => y === 0));
const BIG = SHAPES.findIndex((s) => s.cells.length === 9);

/** A state with a chosen tray. */
const withTray = (shapes: number[], seed = 1): FitState => {
  const s = createFitState(createRng(seed));
  s.tray = shapes.map((shape) => ({ shape, color: 1 }));
  return s;
};
const fillRow = (s: FitState, r: number, except: number[] = []) => {
  for (let c = 0; c < SIZE; c++) if (!except.includes(c)) s.board[r * SIZE + c] = 2;
};

describe('block fit placement', () => {
  it('fits only inside the board on empty cells', () => {
    const s = withTray([BAR4, DOT, DOT]);
    expect(canPlace(s.board, s.tray[0]!, 4, 0)).toBe(true);
    expect(canPlace(s.board, s.tray[0]!, 5, 0)).toBe(false);
    s.board[6] = 1;
    expect(canPlace(s.board, s.tray[0]!, 4, 0)).toBe(false);
  });

  it('places a piece, scores its blocks and empties the slot', () => {
    const s = withTray([BAR4, DOT, DOT]);
    const res = place(s, 0, 0, 0)!;
    expect(res.points).toBe(4);
    expect(s.score).toBe(4);
    expect(s.tray[0]).toBeNull();
    expect(place(s, 0, 0, 1)).toBeNull(); // slot already used
  });

  it('a full row clears; row and column clear together', () => {
    const s = withTray([DOT, DOT, DOT]);
    fillRow(s, 7, [3]);
    for (let r = 0; r < 7; r++) s.board[r * SIZE + 3] = 3;
    expect(wouldClear(s.board, s.tray[0]!, 3, 7)).toEqual({ rows: [7], cols: [3] });
    const res = place(s, 0, 3, 7)!;
    expect(res.rows).toEqual([7]);
    expect(res.cols).toEqual([3]);
    expect(res.cleared).toHaveLength(15);
    expect(s.board.every((v) => v === 0)).toBe(true);
    expect(res.points).toBe(1 + 80 * 3); // two lines: 80 × (1+2)
  });

  it('combos grow with consecutive clears and fade after three misses', () => {
    const s = withTray([DOT, DOT, DOT]);
    fillRow(s, 0, [0]);
    expect(place(s, 0, 0, 0)!.points).toBe(1 + 80);
    fillRow(s, 1, [0]);
    expect(place(s, 1, 0, 1)!.points).toBe(1 + 80 * 2);
    expect(s.combo).toBe(2);
    s.tray = [0, 1, 2].map(() => ({ shape: DOT, color: 1 }));
    place(s, 0, 5, 5);
    place(s, 1, 6, 5);
    expect(s.combo).toBe(2);
    place(s, 2, 7, 6);
    expect(s.combo).toBe(0);
  });

  it('deals three new shapes once all are placed', () => {
    const s = withTray([DOT, DOT, DOT]);
    place(s, 0, 0, 0);
    place(s, 1, 2, 0);
    expect(s.tray.filter(Boolean)).toHaveLength(1);
    place(s, 2, 4, 0);
    expect(s.tray.filter(Boolean)).toHaveLength(3);
  });

  it('ends when nothing in the tray fits', () => {
    const s = withTray([DOT, BIG, BIG]);
    // A checkerboard: no full lines, and only single holes.
    for (let i = 0; i < SIZE * SIZE; i++) s.board[i] = ((i % SIZE) + Math.floor(i / SIZE)) % 2 ? 1 : 0;
    expect(fitsAnywhere(s.board, s.tray[1]!)).toBe(false);
    place(s, 0, 0, 0);
    expect(s.over).toBe(true);
  });
});

describe('block fit dealing', () => {
  it('easy deals smaller shapes than hard', () => {
    const avg = (d: 'easy' | 'hard') => {
      const rng = createRng(9);
      const sizes: number[] = [];
      for (let i = 0; i < 300; i++) for (const p of createFitState(rng, d).tray) sizes.push(SHAPES[p!.shape]!.cells.length);
      return sizes.reduce((x, y) => x + y, 0) / sizes.length;
    };
    expect(avg('easy')).toBeLessThan(avg('hard'));
  });

  it('a random player survives a while on normal', () => {
    let total = 0;
    for (let seed = 1; seed <= 10; seed++) {
      const s = createFitState(createRng(seed));
      let moves = 0;
      while (!s.over && moves < 400) {
        const slot = s.tray.findIndex((p) => p && fitsAnywhere(s.board, p));
        let done = false;
        for (let r = 0; r < SIZE && !done; r++) for (let c = 0; c < SIZE && !done; c++) done = !!place(s, slot, c, r);
        moves++;
      }
      total += moves;
    }
    expect(total / 10).toBeGreaterThan(20);
  });
});
