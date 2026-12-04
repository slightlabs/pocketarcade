import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import { STRINGS } from './strings';
import { createWordState, hint, lineCells, SETTINGS, submit, THEMES, timeBonus, type Placed, type WordState } from './logic';

const cellsOf = (w: Placed) => Array.from({ length: w.word.length }, (_, k) => ({ c: w.c + w.dc * k, r: w.r + w.dr * k }));
const read = (s: WordState, w: Placed) => cellsOf(w).map(({ c, r }) => s.grid[r * s.size + c]).join('');

describe('word search puzzles', () => {
  it('hides every word on the grid, using only allowed directions', () => {
    for (const d of ['easy', 'normal', 'hard'] as const)
      for (let seed = 1; seed <= 20; seed++) {
        const s = createWordState(createRng(seed), d);
        expect(s.words).toHaveLength(SETTINGS[d].words);
        expect(s.grid).toHaveLength(SETTINGS[d].size ** 2);
        expect(s.grid.every((ch) => /^[A-Z]$/.test(ch))).toBe(true);
        for (const w of s.words) {
          expect(read(s, w)).toBe(w.word);
          expect(SETTINGS[d].dirs.some(([dc, dr]) => dc === w.dc && dr === w.dr)).toBe(true);
        }
      }
  });

  it('theme words are unique, uppercase and fit the smallest grid mostly', () => {
    for (const t of THEMES) {
      expect(new Set(t.words).size).toBe(t.words.length);
      expect(t.words.every((w) => /^[A-Z]{3,8}$/.test(w))).toBe(true);
      expect(t.words.filter((w) => w.length <= 8).length).toBeGreaterThanOrEqual(SETTINGS.easy.words);
    }
  });

  it('builds Spanish puzzles from Spanish themes and letters', () => {
    const { themes, fill } = STRINGS.es;
    expect(themes!.length).toBeGreaterThanOrEqual(THEMES.length);
    for (const t of themes!) {
      expect(new Set(t.words).size).toBe(t.words.length);
      expect(t.words.every((w) => /^[A-ZÑ]{3,8}$/.test(w))).toBe(true);
    }
    for (const d of ['easy', 'normal', 'hard'] as const)
      for (let seed = 1; seed <= 10; seed++) {
        const s = createWordState(createRng(seed), d, themes!, fill!);
        expect(themes!.some((t) => t.name === s.theme)).toBe(true);
        expect(s.grid.every((ch) => fill!.includes(ch) || s.words.some((w) => w.word.includes(ch)))).toBe(true);
        for (const w of s.words) expect(read(s, w)).toBe(w.word);
      }
  });
});

describe('word search selection', () => {
  it('snaps drags to straight lines', () => {
    expect(lineCells(10, 0, 0, 3, 0)).toHaveLength(4);
    expect(lineCells(10, 0, 0, 3, 1)).toEqual([{ c: 0, r: 0 }, { c: 1, r: 0 }, { c: 2, r: 0 }, { c: 3, r: 0 }]);
    expect(lineCells(10, 0, 0, 3, 3).at(-1)).toEqual({ c: 3, r: 3 });
    expect(lineCells(10, 5, 5, 2, 5).at(-1)).toEqual({ c: 2, r: 5 });
  });

  it('finding a word scores its letters, forwards or backwards', () => {
    const s = createWordState(createRng(3), 'normal');
    const w = s.words[0]!;
    const cells = cellsOf(w);
    expect(submit(s, cells.slice(0, -1))).toBe(-1);
    expect(submit(s, cells.reverse())).toBe(0);
    expect(w.found).toBe(true);
    expect(s.score).toBe(w.word.length * 10);
    expect(submit(s, cellsOf(w))).toBe(-1); // already found
  });

  it('finding them all adds the time bonus', () => {
    const s = createWordState(createRng(3), 'easy');
    s.time = 100;
    let letters = 0;
    for (const w of s.words) {
      submit(s, cellsOf(w));
      letters += w.word.length;
    }
    expect(s.done).toBe(true);
    expect(s.score).toBe(letters * 10 + timeBonus(s));
    expect(timeBonus(s)).toBe(500);
  });

  it('a hint lights a word and costs points', () => {
    const s = createWordState(createRng(3), 'easy');
    s.score = 100;
    const i = hint(s);
    expect(s.words[i]!.found).toBe(false);
    expect(s.score).toBe(70);
    submit(s, cellsOf(s.words[i]!));
    expect(s.hinted).toBe(-1);
  });
});
