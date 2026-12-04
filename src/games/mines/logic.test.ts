import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import { createMinesState, flagsLeft, neighbours, reveal, SIZES, timeBonus, toggleFlag, type MinesState } from './logic';

/** A small board with mines placed by hand. */
const fixed = (mines: number[], cols = 5, rows = 5): MinesState => {
  const s = createMinesState(createRng(1), 'easy');
  Object.assign(s, { cols, rows, mines: mines.length, started: true });
  const n = cols * rows;
  s.mine = new Array<boolean>(n).fill(false);
  s.open = new Array<boolean>(n).fill(false);
  s.flag = new Array<boolean>(n).fill(false);
  mines.forEach((m) => (s.mine[m] = true));
  s.count = s.mine.map((_, i) => neighbours(s, i).filter((j) => s.mine[j]).length);
  return s;
};

describe('mines', () => {
  it('the first tap is always safe and opens an area', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const s = createMinesState(createRng(seed), 'hard');
      const i = (seed * 7) % (s.cols * s.rows);
      const res = reveal(s, i);
      expect(res.boom).toBe(false);
      expect(s.count[i]).toBe(0);
      expect(res.opened.length).toBeGreaterThan(1);
      expect(s.mine.filter(Boolean)).toHaveLength(SIZES.hard.mines);
    }
  });

  it('numbers count neighbouring mines; zeros flood open', () => {
    const s = fixed([24]);
    expect(s.count[18]).toBe(1);
    const res = reveal(s, 0);
    expect(res.opened).toHaveLength(24);
    expect(s.won).toBe(true);
  });

  it('a mine ends the game', () => {
    const s = fixed([12]);
    expect(reveal(s, 12).boom).toBe(true);
    expect(s.lost).toBe(true);
    expect(reveal(s, 0).opened).toHaveLength(0);
  });

  it('flags protect cells and count down', () => {
    const s = fixed([12, 13]);
    toggleFlag(s, 12);
    expect(flagsLeft(s)).toBe(1);
    expect(reveal(s, 12).opened).toHaveLength(0);
    toggleFlag(s, 12);
    expect(flagsLeft(s)).toBe(2);
  });

  it('chording opens the rest once flags match the number', () => {
    const s = fixed([0]);
    reveal(s, 6); // a "1"
    expect(reveal(s, 6).opened).toHaveLength(0); // no flags yet
    toggleFlag(s, 0);
    const res = reveal(s, 6);
    expect(res.boom).toBe(false);
    expect(res.opened.length).toBeGreaterThan(0);
    expect(s.won).toBe(true);
  });

  it('scores per cell and adds a time bonus on a clear', () => {
    const s = fixed([24]);
    s.time = 100;
    reveal(s, 0);
    expect(s.score).toBe(24 * SIZES.easy.perCell + timeBonus(s));
    expect(timeBonus(s)).toBe(500);
  });
});
