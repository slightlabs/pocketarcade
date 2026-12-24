import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import { STRINGS } from './strings';
import { answer, createRun, LIVES, makeGrid, makeQuestion, makeSequence, MAX_LEVEL, pointsFor, ruleValue, type Figure } from './logic';

const same = (a: Figure, b: Figure) => a.shape === b.shape && a.count === b.count && a.fill === b.fill;

/** True if a figure in the last cell keeps every attribute following some simple rule. */
function fitsGrid(cells: Figure[], f: Figure): boolean {
  const grid = [...cells.slice(0, 8), f];
  return (['shape', 'count', 'fill'] as const).every((k) => {
    const v = (r: number, c: number) => grid[r * 3 + c]![k];
    const rows = [0, 1, 2].every((r) => v(r, 0) === v(r, 1) && v(r, 1) === v(r, 2));
    const cols = [0, 1, 2].every((c) => v(0, c) === v(1, c) && v(1, c) === v(2, c));
    // Every row and column holds the same three values.
    const key = (vals: number[]) => [...vals].sort().join();
    const want = key([v(0, 0), v(0, 1), v(0, 2)]);
    const latin =
      new Set([v(0, 0), v(0, 1), v(0, 2)]).size === 3 &&
      [0, 1, 2].every((r) => key([v(r, 0), v(r, 1), v(r, 2)]) === want) &&
      [0, 1, 2].every((c) => key([v(0, c), v(1, c), v(2, c)]) === want);
    return rows || cols || latin;
  });
}

describe('pattern sense logic', () => {
  it('builds sequences whose answer is among four distinct positive options', () => {
    const rng = createRng(3);
    for (let level = 1; level <= MAX_LEVEL; level++) {
      for (let k = 0; k < 200; k++) {
        const q = makeSequence(rng, level);
        expect(q.terms).toHaveLength(6);
        expect(new Set(q.options).size).toBe(4);
        expect(q.options.every((o) => o > 0)).toBe(true);
        expect(q.options[q.answer]).toBe(q.terms[5]);
        expect(q.explain.length).toBeGreaterThan(10);
      }
    }
  });

  it('builds grids where exactly one option fits the rules', () => {
    const rng = createRng(5);
    for (let level = 1; level <= MAX_LEVEL; level++) {
      for (let k = 0; k < 200; k++) {
        const q = makeGrid(rng, level);
        expect(q.cells).toHaveLength(9);
        expect(q.options).toHaveLength(4);
        expect(same(q.options[q.answer]!, q.cells[8]!)).toBe(true);
        const fitting = q.options.filter((o) => fitsGrid(q.cells, o));
        expect(fitting).toHaveLength(1);
        expect(q.explain.length).toBeGreaterThan(10);
      }
    }
  });

  it('latin squares use each value once per row and column', () => {
    for (const flip of [false, true]) {
      for (let r = 0; r < 3; r++) {
        expect(new Set([0, 1, 2].map((c) => ruleValue('latin', r, c, flip))).size).toBe(3);
        expect(new Set([0, 1, 2].map((c) => ruleValue('latin', c, r, flip))).size).toBe(3);
      }
    }
  });

  it('levels up every three correct answers and ends after three mistakes', () => {
    const run = createRun('easy');
    expect(run.level).toBe(1);
    expect(answer(run, true)).toBe(pointsFor(1, 0));
    answer(run, true);
    answer(run, true);
    expect(run.level).toBe(2);
    expect(run.streak).toBe(3);
    answer(run, false);
    expect(run.streak).toBe(0);
    expect(run.lives).toBe(LIVES - 1);
    answer(run, false);
    answer(run, false);
    expect(run.over).toBe(true);
    expect(answer(run, true)).toBe(0);
    expect(createRun('hard').level).toBeGreaterThan(createRun('normal').level);
  });

  it('explains every kind of question in Spanish', () => {
    const rng = createRng(8);
    const english = /\b(each|every|the|number|row|column|steps)\b/i;
    for (let level = 1; level <= MAX_LEVEL; level++) {
      for (let k = 0; k < 100; k++) {
        for (const q of [makeSequence(rng, level, STRINGS.es.rules), makeGrid(rng, level, STRINGS.es.rules)]) {
          expect(q.explain.length).toBeGreaterThan(10);
          expect(q.explain).not.toMatch(english);
        }
      }
    }
  });

  it('tags every question with a topic named in both languages', () => {
    const rng = createRng(5);
    for (let level = 1; level <= MAX_LEVEL; level++) {
      for (let k = 0; k < 60; k++) {
        const q = makeQuestion(rng, level);
        expect(STRINGS.en.topics[q.topic]).toBeTruthy();
        expect(STRINGS.es.topics[q.topic]).toBeTruthy();
        expect(STRINGS.zh.topics[q.topic]).toBeTruthy();
      }
    }
  });
});
