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

describe('minefield tour', () => {
  it('every field shape is one joined piece with room to open', async () => {
    const { FIELDS, fieldSetup, neighbours } = await import('./logic');
    FIELDS.forEach((_, i) => {
      const st = fieldSetup(i);
      const open = st.hole.map((h, k) => (h ? -1 : k)).filter((k) => k >= 0);
      expect(open.length, `field ${i + 1}`).toBeGreaterThan(40);
      expect(st.mines).toBeGreaterThan(4);
      const seen = new Set([open[0]!]);
      const stack = [open[0]!];
      while (stack.length)
        for (const j of neighbours({ cols: st.cols, rows: st.rows, hole: st.hole }, stack.pop()!))
          if (!seen.has(j)) {
            seen.add(j);
            stack.push(j);
          }
      expect(seen.size).toBe(open.length);
    });
  });

  it('mines never sit in holes; hearts absorb mines until the last', async () => {
    const { createMinesState, fieldSetup, reveal } = await import('./logic');
    const st = fieldSetup(4);
    const s = createMinesState(createRng(2), 'normal', st);
    const first = st.hole.findIndex((h) => !h) + st.cols * 3;
    const start = st.hole[first] ? st.hole.findIndex((h) => !h) : first;
    reveal(s, start);
    expect(s.mine.some((m, k) => m && st.hole[k])).toBe(false);
    expect(s.mine.filter(Boolean)).toHaveLength(st.mines);
    const mines = s.mine.map((m, k) => (m ? k : -1)).filter((k) => k >= 0);
    expect(reveal(s, mines[0]!).hit).toBe(true);
    expect(s.lives).toBe(2);
    expect(s.flag[mines[0]!]).toBe(true);
    reveal(s, mines[1]!);
    expect(s.lost).toBe(false);
    expect(reveal(s, mines[2]!).boom).toBe(true);
    expect(s.lost).toBe(true);
  });

  it('clearing a shaped field wins', async () => {
    const { createMinesState, fieldSetup, reveal } = await import('./logic');
    const st = fieldSetup(1);
    const s = createMinesState(createRng(4), 'normal', st);
    const start = Math.floor(st.rows / 2) * st.cols + Math.floor(st.cols / 2);
    reveal(s, start);
    for (let k = 0; k < s.mine.length; k++) if (!s.mine[k] && !st.hole[k] && !s.open[k]) reveal(s, k);
    expect(s.won).toBe(true);
  });
});
