import { describe, expect, it } from 'vitest';
import { STRINGS } from './strings';
import {
  cell, CHIME, COLS, decode, DROPS, emptyBoard, encode, FLIP, freq, judge, LEFT, level, LEVELS, newProgress, pieces, PER_WORLD, play, RIGHT, ROWS, SCALES, SPLIT, solved, starsFor, starterSong, toolsFor, tuneOf, unlocked, WORLDS,
} from './logic';

const board = (...p: [number, number, number][]) => {
  const b = emptyBoard();
  for (const [kind, col, row] of p) b[cell(col, row)] = kind;
  return b;
};
const notes = (b: number[], drops: { col: number; at: number }[]) => tuneOf(b, drops).map((n) => `${n.at}:${n.col}`).join(' ');

describe('chimewright tunes', () => {
  it('has thirty, all different, all named in both languages', () => {
    expect(LEVELS).toBe(WORLDS * PER_WORLD);
    const tunes = Array.from({ length: LEVELS }, (_, i) => JSON.stringify([level(i).tune, level(i).scale]));
    expect(new Set(tunes).size).toBe(LEVELS);
    for (const s of Object.values(STRINGS)) expect(new Set(s.tunes).size).toBe(LEVELS);
  });

  it.each(Array.from({ length: LEVELS }, (_, i) => [i + 1]))('tune %i is a puzzle with a solution, and every piece matters', (n) => {
    const l = level(n - 1);
    expect(l.tune.length).toBeGreaterThanOrEqual(3);
    expect(l.tune[0]!.at).toBeLessThanOrEqual(2);
    expect(solved(judge(l.tune, tuneOf(l.solution, l.drops)))).toBe(true);
    expect(starsFor(pieces(l.solution), l.par)).toBe(3);
    expect(solved(judge(l.tune, tuneOf(emptyBoard(), l.drops)))).toBe(false);
    const tools = toolsFor(n - 1);
    l.solution.forEach((p, i) => {
      if (!p) return;
      expect(tools).toContain(p);
      const less = [...l.solution];
      less[i] = 0;
      expect(solved(judge(l.tune, tuneOf(less, l.drops)))).toBe(false);
    });
    for (const d of l.drops) expect(d.col >= 0 && d.col < COLS && d.at >= 0).toBe(true);
  });
});

describe('chimewright rules', () => {
  it('rings a chime on the beat its row is reached', () => {
    expect(notes(board([CHIME, 3, 4]), [{ col: 3, at: 0 }, { col: 3, at: 2 }])).toBe('4:3 6:3');
  });
  it('ramps move a marble over; off the edge it is gone', () => {
    expect(notes(board([RIGHT, 3, 0], [CHIME, 4, 1]), [{ col: 3, at: 0 }])).toBe('1:4');
    expect(notes(board([LEFT, 0, 0], [CHIME, 0, 1]), [{ col: 0, at: 0 }])).toBe('');
  });
  it('splitters make two marbles', () => {
    expect(notes(board([SPLIT, 3, 0], [CHIME, 2, 1], [CHIME, 4, 1]), [{ col: 3, at: 0 }])).toBe('1:2 1:4');
  });
  it('flippers take turns, left first, and start again each time', () => {
    const b = board([FLIP, 3, 0], [CHIME, 2, 1], [CHIME, 4, 1]);
    const drops = [0, 1, 2].map((at) => ({ col: 3, at }));
    expect(notes(b, drops)).toBe('1:2 2:4 3:2');
    expect(notes(b, drops)).toBe('1:2 2:4 3:2');
  });
  it('two marbles meeting become one and ring once', () => {
    expect(notes(board([RIGHT, 2, 0], [LEFT, 4, 0], [CHIME, 3, 1]), [{ col: 2, at: 0 }, { col: 4, at: 0 }])).toBe('1:3');
  });
  it('ends when the last marble leaves', () => {
    expect(play(emptyBoard(), [{ col: 0, at: 3 }])).toHaveLength(3 + ROWS);
    expect(play(emptyBoard(), [])).toHaveLength(0);
  });
  it('judges missing and extra notes', () => {
    const v = judge([{ at: 0, col: 0 }, { at: 1, col: 1 }], [{ at: 0, col: 0 }, { at: 1, col: 2 }]);
    expect(v).toEqual({ right: 1, missed: 1, extra: 1 });
  });
  it('every scale has a rising note for each column', () => {
    SCALES.forEach((s, k) => {
      expect(s).toHaveLength(COLS);
      for (let c = 1; c < COLS; c++) expect(freq(k, c)).toBeGreaterThan(freq(k, c - 1));
    });
    expect(freq(1, 0)).toBeCloseTo(220);
  });
});

describe('chimewright progress and sharing', () => {
  it('opens the first tune of each world, then in order', () => {
    const p = newProgress();
    expect([0, 1, 6, 7].map((i) => unlocked(p, i))).toEqual([true, false, true, false]);
    p.stars[0] = 1;
    expect(unlocked(p, 1)).toBe(true);
  });
  it('songs survive being made into a code', () => {
    const s = starterSong();
    expect(decode(encode(s))).toEqual(s);
    const full = { scale: 3, board: Array.from({ length: COLS * ROWS }, (_, i) => i % 6), drops: Array.from({ length: DROPS }, (_, i) => ({ col: i % COLS, at: i })) };
    expect(encode(full)).toMatch(/^[\w-]+$/);
    expect(decode(encode(full))).toEqual(full);
    expect(decode(encode({ ...s, drops: [] }))).toEqual({ ...s, drops: [] });
  });
  it('ignores damaged codes', () => {
    const c = encode(starterSong());
    for (const bad of [undefined, '', 'x', c.slice(0, 20), `2${c.slice(1)}`, `19${c.slice(2)}`, `${c}a`, `${c}zz`, `${c}${c.slice(-2)}`, `${c.slice(0, 5)}Z${c.slice(6)}`, `${c}é0`]) expect(decode(bad)).toBeNull();
  });
});
