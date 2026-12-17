import { describe, expect, it } from 'vitest';
import { THEMES } from './words';
import {
  begin, dailyPuzzle, dailyScore, findTyped, isPath, LEVELS, levelPuzzle, newProgress, nextMove, PACKS, paths, PER_PACK, spell, starsFor, trace, unlocked,
  type Lang, type Puzzle,
} from './logic';

const LANGS: Lang[] = ['en', 'es'];
function check(p: Puzzle, label: string) {
  expect(p.grid.length, label).toBe(p.cols);
  for (const c of p.grid) expect(c.length, label).toBe(p.rows);
  let s = begin(p);
  expect(new Set(s.left).size, label).toBe(s.left.length);
  for (const step of p.solution) {
    expect(isPath(step.path), label).toBe(true);
    expect(spell(s.grid, step.path), label).toBe(step.word);
    s = trace(s, step.path)!;
    expect(s, label).not.toBeNull();
  }
  expect(s.left, label).toEqual([]);
  expect(s.grid.every((c) => c.length === 0), label).toBe(true);
}

describe('unravel words', () => {
  it.each(LANGS.map((l) => [l]))('%s lists are clean', (l) => {
    expect(THEMES[l]).toHaveLength(24);
    expect(new Set(THEMES[l].map((t) => t.clue)).size).toBe(24);
    for (const t of THEMES[l]) {
      expect(t.words, t.clue).toHaveLength(16);
      expect(new Set(t.words).size, t.clue).toBe(16);
      for (const w of t.words) expect(w, t.clue).toMatch(l === 'es' ? /^[A-ZÑ]{3,9}$/ : /^[A-Z]{3,9}$/);
    }
  });
});

describe('unravel puzzles', () => {
  it.each(LANGS.map((l) => [l]))('every %s level can be undone to the last letter', (l) => {
    expect(LEVELS).toBe(PACKS * PER_PACK);
    const seen = new Set<string>();
    for (let lv = 0; lv < LEVELS; lv++) {
      const p = levelPuzzle(l, lv);
      check(p, `${l} ${lv + 1}`);
      seen.add(JSON.stringify(p.grid));
      expect(nextMove(begin(p)), `${l} ${lv + 1}`).not.toBe('stuck');
    }
    expect(seen.size).toBe(LEVELS);
  });

  it.each(LANGS.map((l) => [l]))('a year of %s dailies works, and each is the same for everyone', (l) => {
    const clues = new Set<string>();
    for (let d = 0; d < 365; d++) {
      const day = new Date(Date.UTC(2026, 0, 1 + d)).toISOString().slice(0, 10);
      const p = dailyPuzzle(l, day);
      check(p, `${l} ${day}`);
      clues.add(p.clue);
      if (d % 30 === 0) expect(dailyPuzzle(l, day)).toEqual(p);
    }
    expect(clues.size).toBeGreaterThan(20);
  });

  it('following the hints always finishes', () => {
    for (const l of LANGS) for (const lv of [0, 13, 29, 41, 59]) {
      let s = begin(levelPuzzle(l, lv));
      while (s.left.length) {
        const m = nextMove(s);
        expect(Array.isArray(m), `${l} ${lv + 1}`).toBe(true);
        s = trace(s, m as Exclude<typeof m, null | 'stuck'>)!;
      }
      expect(s.grid.flat()).toEqual([]);
    }
  });
});

describe('unravel rules', () => {
  const s = { grid: [['C', 'A'], ['T', 'X'], ['Ñ', 'O', 'S']], left: ['CAT', 'OÑ'], found: [] };
  it('letters drop when a word goes', () => {
    const n = trace(s, [{ c: 0, r: 0 }, { c: 0, r: 1 }, { c: 1, r: 0 }])!;
    expect(n.grid).toEqual([[], ['X'], ['Ñ', 'O', 'S']]);
    expect(n.left).toEqual(['OÑ']);
  });
  it('refuses jumps, repeats and words that are not hidden here', () => {
    expect(trace(s, [{ c: 0, r: 0 }, { c: 2, r: 1 }])).toBeNull();
    expect(isPath([{ c: 0, r: 0 }, { c: 0, r: 1 }, { c: 0, r: 0 }])).toBe(false);
    expect(trace(s, [{ c: 1, r: 1 }, { c: 2, r: 1 }])).toBeNull();
  });
  it('notices a tangle', () => {
    expect(nextMove({ grid: [['C', 'X'], [], ['A', 'T']], left: ['CAT'], found: [] })).toBe('stuck');
  });
  it('typing finds a path, with N standing in for Ñ', () => {
    expect(paths(s.grid, 'ON')).toHaveLength(1);
    expect(findTyped(s, 'ON')).toEqual([{ c: 2, r: 1 }, { c: 2, r: 0 }]);
    expect(findTyped(s, 'DOG')).toBeNull();
  });
  it('scores and unlocks', () => {
    expect([0, 1, 3, 4].map(starsFor)).toEqual([3, 2, 2, 1]);
    expect(dailyScore(0, 60)).toBeGreaterThan(dailyScore(2, 60));
    const p = newProgress();
    expect([0, 1, 12].map((i) => unlocked(p, i))).toEqual([true, false, true]);
  });
});
