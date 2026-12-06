import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import { unpack } from '../daily-five/logic';
import { ANSWERS } from '../shared/words-en5';
import { COMMON } from '../shared/words-en4';
import {
  LEVELS,
  MISS_COST,
  cellsOf,
  createFitState,
  finalScore,
  letters,
  makeLayout,
  placeWord,
  removeWord,
  slotsAt,
  type FitState,
  type Layout,
} from './logic';

const pool = [...unpack(ANSWERS), ...unpack(COMMON, 4)];

/** Every cell holds one letter, words only meet at crossings, and all words connect. */
function checkLayout(l: Layout) {
  const grid = new Map<string, string>();
  for (const s of l.slots)
    cellsOf(s, s.word.length).forEach(([r, c], i) => {
      const k = `${r},${c}`;
      if (grid.has(k)) expect(grid.get(k)).toBe(s.word[i]);
      grid.set(k, s.word[i]!);
      expect(r).toBeGreaterThanOrEqual(0);
      expect(c).toBeGreaterThanOrEqual(0);
      expect(r).toBeLessThan(l.rows);
      expect(c).toBeLessThan(l.cols);
    });
  // Reading the grid back finds exactly the slots' words (no accidental extra words).
  const runs: string[] = [];
  for (const dir of ['across', 'down'] as const)
    for (let a = 0; a < (dir === 'across' ? l.rows : l.cols); a++) {
      let run = '';
      for (let b = 0; b <= (dir === 'across' ? l.cols : l.rows); b++) {
        const ch = grid.get(dir === 'across' ? `${a},${b}` : `${b},${a}`);
        if (ch) run += ch;
        else {
          if (run.length > 1) runs.push(run);
          run = '';
        }
      }
    }
  expect(runs.sort()).toEqual(l.slots.map((s) => s.word).sort());
}

/** Solve by placing each slot's own word. */
const solve = (s: FitState) =>
  s.layout.slots.forEach((slot, i) => {
    if (s.placed[i] === -2) return;
    const w = s.words.findIndex((x, k) => x === slot.word && !s.placed.includes(k));
    placeWord(s, i, w);
  });

describe('word fit', () => {
  it('builds clean crossword layouts at every level', () => {
    for (const d of ['easy', 'normal', 'hard'] as const)
      for (let seed = 1; seed <= 15; seed++) {
        const l = makeLayout(pool, createRng(seed), d);
        expect(l.slots).toHaveLength(LEVELS[d].words);
        expect(new Set(l.slots.map((s) => s.word)).size).toBe(l.slots.length);
        expect(Math.max(l.rows, l.cols)).toBeLessThanOrEqual(LEVELS[d].size);
        checkLayout(l);
      }
  });

  it('starts with the longest word filled in and lists the rest', () => {
    const s = createFitState(makeLayout(pool, createRng(4), 'normal'));
    const starter = s.placed.indexOf(-2);
    expect(Math.max(...s.layout.slots.map((x) => x.word.length))).toBe(s.layout.slots[starter]!.word.length);
    expect(s.words).toHaveLength(s.layout.slots.length - 1);
    expect(placeWord(s, starter, 0)).toEqual({ ok: false, reason: 'locked' });
  });

  it('refuses wrong lengths and clashing letters, counting misses', () => {
    const s = createFitState(makeLayout(pool, createRng(5), 'normal'));
    const starter = s.placed.indexOf(-2);
    const crossing = s.layout.slots.findIndex((slot, i) => {
      if (i === starter) return false;
      const sc = cellsOf(s.layout.slots[starter]!, s.layout.slots[starter]!.word.length);
      return cellsOf(slot, slot.word.length).some(([r, c]) => sc.some(([a, b]) => a === r && b === c));
    });
    const len = s.layout.slots[crossing]!.word.length;
    const wrongLen = s.words.findIndex((w) => w.length !== len);
    if (wrongLen >= 0) expect(placeWord(s, crossing, wrongLen)).toEqual({ ok: false, reason: 'length' });
    // A same-length word that disagrees with the starter where they cross.
    const shown = letters(s);
    const clash = s.words.findIndex((w) => w.length === len && cellsOf(s.layout.slots[crossing]!, len).some(([r, c], k) => shown.has(`${r},${c}`) && shown.get(`${r},${c}`) !== w[k]));
    if (clash >= 0) {
      expect(placeWord(s, crossing, clash)).toEqual({ ok: false, reason: 'clash' });
      expect(s.misses).toBe(1);
    }
  });

  it('wins when every slot is filled, and scores speed and misses', () => {
    const s = createFitState(makeLayout(pool, createRng(6), 'easy'), 'easy');
    s.time = 100;
    solve(s);
    expect(s.won).toBe(true);
    expect(s.score).toBe(LEVELS.easy.base + 200 * 2);
    s.misses = 4;
    expect(finalScore(s)).toBe(LEVELS.easy.base + 400 - 4 * MISS_COST);
    s.time = 10_000;
    s.misses = 1000;
    expect(finalScore(s)).toBe(100);
  });

  it('moves a word between slots and clears slots', () => {
    const s = createFitState(makeLayout(pool, createRng(8), 'hard'), 'hard');
    const free = s.layout.slots.map((_, i) => i).filter((i) => s.placed[i] === -1);
    const a = free[0]!;
    const w = s.words.indexOf(s.layout.slots[a]!.word);
    expect(placeWord(s, a, w).ok).toBe(true);
    expect(removeWord(s, a)).toBe(true);
    expect(s.placed[a]).toBe(-1);
    expect(removeWord(s, a)).toBe(false);
    const cell = cellsOf(s.layout.slots[a]!, 1)[0]!;
    expect(slotsAt(s, cell[0], cell[1])).toContain(a);
  });
});
