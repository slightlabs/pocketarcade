import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import {
  countSolutions,
  createSudokuState,
  enter,
  finishBonus,
  generate,
  hint,
  MAX_MISTAKES,
  PEERS,
  TUNING,
  undo,
  type SudokuState,
} from './logic';

const valid = (g: number[]) => {
  for (let i = 0; i < 81; i++) if (g[i]! < 1 || PEERS[i]!.some((p) => g[p] === g[i])) return false;
  return true;
};
const emptyCell = (s: SudokuState, k = 0) => s.values.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0)[k]!;
const wrongDigit = (s: SudokuState, i: number) => (s.solution[i]! % 9) + 1;

describe('sudoku generator', () => {
  it('makes valid puzzles with exactly one solution, fewer clues when harder', () => {
    const clues: Record<string, number> = {};
    for (const d of ['easy', 'normal', 'hard'] as const) {
      const { puzzle, solution } = generate(createRng(7), d);
      expect(valid(solution)).toBe(true);
      expect(puzzle.every((v, i) => v === 0 || v === solution[i])).toBe(true);
      expect(countSolutions(puzzle, 2)).toBe(1);
      clues[d] = puzzle.filter(Boolean).length;
      expect(clues[d]).toBeGreaterThanOrEqual(TUNING[d].clues);
    }
    expect(clues.easy).toBeGreaterThan(clues.normal!);
    expect(clues.normal).toBeGreaterThan(clues.hard!);
  });

  it('is fast enough to generate on a phone', () => {
    const t = performance.now();
    for (let seed = 1; seed <= 5; seed++) generate(createRng(seed), 'hard');
    expect((performance.now() - t) / 5).toBeLessThan(400);
  });

  it('detects contradictions and multiple solutions', () => {
    const g = new Array<number>(81).fill(0);
    expect(countSolutions(g, 2)).toBe(2);
    g[0] = 5;
    g[1] = 5;
    expect(countSolutions(g, 2)).toBe(0);
  });
});

describe('sudoku play', () => {
  it('scores correct numbers once, and clears matching notes nearby', () => {
    const s = createSudokuState(createRng(3));
    const i = emptyCell(s);
    const peer = PEERS[i]!.find((p) => !s.values[p])!;
    s.notesMode = true;
    s.selected = peer;
    enter(s, s.solution[i]!);
    expect(s.notes[peer]).toBe(1 << s.solution[i]!);
    s.notesMode = false;
    s.selected = i;
    expect(enter(s, s.solution[i]!)).toBe('correct');
    expect(s.score).toBe(TUNING.normal.cellPoints);
    expect(s.notes[peer]).toBe(0);
    undo(s);
    expect(s.values[i]).toBe(0);
    enter(s, s.solution[i]!);
    expect(s.score).toBe(TUNING.normal.cellPoints); // no double points
  });

  it('marks mistakes, and three end the game', () => {
    const s = createSudokuState(createRng(3));
    for (let k = 0; k < MAX_MISTAKES; k++) {
      s.selected = emptyCell(s, k);
      const r = enter(s, wrongDigit(s, s.selected));
      expect(r).toBe(k < MAX_MISTAKES - 1 ? 'wrong' : 'failed');
      expect(s.wrong[s.selected]).toBe(true);
    }
    expect(s.failed).toBe(true);
    expect(enter(s, 1)).toBe('none');
  });

  it('clues cannot be changed; a wrong number can be replaced', () => {
    const s = createSudokuState(createRng(3));
    s.selected = s.given.indexOf(true);
    expect(enter(s, 1)).toBe('none');
    const i = emptyCell(s);
    s.selected = i;
    enter(s, wrongDigit(s, i));
    expect(enter(s, s.solution[i]!)).toBe('correct');
    expect(s.wrong[i]).toBe(false);
  });

  it('hints fill a cell for free and cannot be undone', () => {
    const s = createSudokuState(createRng(3));
    s.selected = emptyCell(s);
    const i = hint(s);
    expect(s.values[i]).toBe(s.solution[i]);
    expect(s.score).toBe(0);
    expect(undo(s)).toBe(false);
    expect(s.values[i]).toBe(s.solution[i]);
  });

  it('solving adds a time bonus', () => {
    const s = createSudokuState(createRng(3), 'easy');
    s.time = 300;
    const empties = s.values.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0);
    let last = '';
    for (const i of empties) {
      s.selected = i;
      last = enter(s, s.solution[i]!);
    }
    expect(last).toBe('solved');
    expect(s.done).toBe(true);
    expect(s.score).toBe(empties.length * TUNING.easy.cellPoints + finishBonus(s));
    expect(finishBonus(s)).toBe(1500);
  });
});
