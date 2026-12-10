import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import { cloth, LEVEL_COUNT, levelAt, levelSeed, matches, progress, shows, startDraft, starsFor, type Level } from './logic';

const tiny: Level = {
  cols: 2,
  rows: 2,
  shafts: 2,
  warp: ['W', 'W'],
  weft: ['f', 'f'],
  given: 'threading',
  answer: { threading: [0, 1], lifts: [[true, false], [false, true]] },
};

describe('loomwork', () => {
  it('a lifted warp shows its colour, otherwise the weft shows', () => {
    expect(shows(tiny, tiny.answer, 0, 0)).toBe('W');
    expect(shows(tiny, tiny.answer, 0, 1)).toBe('f');
    expect(cloth(tiny, tiny.answer)).toEqual([['W', 'f'], ['f', 'W']]);
  });

  it('any draft with the same-looking cloth counts', () => {
    // Swap the shafts in both halves: different marks, same cloth.
    expect(matches(tiny, { threading: [1, 0], lifts: [[false, true], [true, false]] })).toBe(true);
    expect(matches(tiny, { threading: [0, 1], lifts: [[false, true], [true, false]] })).toBe(false);
    expect(progress(tiny, { threading: [0, 1], lifts: [[false, true], [true, false]] })).toBe(0);
  });

  it('levels are fixed by seed, start unsolved, and give the right half', () => {
    for (let n = 0; n < LEVEL_COUNT; n++) {
      const a = levelAt(n, createRng(levelSeed(n)));
      expect(levelAt(n, createRng(levelSeed(n)))).toEqual(a);
      expect(matches(a, a.answer)).toBe(true);
      const s = startDraft(a);
      expect(matches(a, s), `level ${n + 1}`).toBe(false);
      if (a.given === 'threading') expect(s.threading).toEqual(a.answer.threading);
      if (a.given === 'lifts') expect(s.lifts).toEqual(a.answer.lifts);
      expect(new Set(cloth(a, a.answer).flat()).size).toBeGreaterThan(1);
    }
  });

  it('stars drop with tips', () => {
    expect(starsFor(0)).toBe(3);
    expect(starsFor(1)).toBe(2);
    expect(starsFor(5)).toBe(1);
  });
});
