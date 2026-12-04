/**
 * Sudoku rules and puzzle generator.
 *
 * - Fill the 9×9 grid so every row, column and 3×3 box has 1–9 once.
 * - Puzzles are generated on the device: a random full grid, then clues are
 *   removed while the solution stays unique. Fewer clues on harder levels.
 * - Points: per correct cell (10 / 15 / 20 by level), and a finish bonus
 *   that shrinks with time. Three mistakes end the game. A hint fills a cell
 *   for no points.
 */
import type { Difficulty } from '../shared/difficulty';

export const N = 9;

export const TUNING: Record<Difficulty, { clues: number; cellPoints: number; bonus: number }> = {
  easy: { clues: 40, cellPoints: 10, bonus: 1 },
  normal: { clues: 32, cellPoints: 15, bonus: 1.5 },
  hard: { clues: 26, cellPoints: 20, bonus: 2 },
};
export const MAX_MISTAKES = 3;

const row = (i: number) => Math.floor(i / 9);
const col = (i: number) => i % 9;
const box = (i: number) => Math.floor(row(i) / 3) * 3 + Math.floor(col(i) / 3);

/** The 20 cells sharing a row, column or box with each cell. */
export const PEERS: number[][] = Array.from({ length: 81 }, (_, i) =>
  Array.from({ length: 81 }, (_, j) => j).filter((j) => j !== i && (row(j) === row(i) || col(j) === col(i) || box(j) === box(i))),
);

const bitCount = (m: number) => {
  let n = 0;
  while (m) {
    m &= m - 1;
    n++;
  }
  return n;
};

/**
 * Count solutions (stopping at `limit`), filling `out` with the first one.
 * Bitmask backtracking, always branching on the cell with the fewest options.
 */
export function countSolutions(grid: number[], limit = 2, out?: number[], rng?: () => number): number {
  const g = grid.slice();
  const rows = new Array<number>(9).fill(0);
  const cols = new Array<number>(9).fill(0);
  const boxes = new Array<number>(9).fill(0);
  for (let i = 0; i < 81; i++) {
    const v = g[i]!;
    if (!v) continue;
    const bit = 1 << v;
    if ((rows[row(i)]! | cols[col(i)]! | boxes[box(i)]!) & bit) return 0; // contradictory clues
    rows[row(i)]! |= bit;
    cols[col(i)]! |= bit;
    boxes[box(i)]! |= bit;
  }
  let found = 0;
  const solve = (): boolean => {
    let best = -1;
    let bestMask = 0;
    let bestCount = 10;
    for (let i = 0; i < 81; i++) {
      if (g[i]) continue;
      const mask = ~(rows[row(i)]! | cols[col(i)]! | boxes[box(i)]!) & 0x3fe;
      const c = bitCount(mask);
      if (c < bestCount) {
        best = i;
        bestMask = mask;
        bestCount = c;
        if (c <= 1) break;
      }
    }
    if (best < 0) {
      found++;
      if (found === 1 && out) out.splice(0, 81, ...g);
      return found >= limit;
    }
    const digits: number[] = [];
    for (let v = 1; v <= 9; v++) if (bestMask & (1 << v)) digits.push(v);
    if (rng)
      for (let k = digits.length - 1; k > 0; k--) {
        const j = Math.floor(rng() * (k + 1));
        [digits[k], digits[j]] = [digits[j]!, digits[k]!];
      }
    const r = row(best);
    const c = col(best);
    const b = box(best);
    for (const v of digits) {
      const bit = 1 << v;
      g[best] = v;
      rows[r]! |= bit;
      cols[c]! |= bit;
      boxes[b]! |= bit;
      if (solve()) return true;
      rows[r]! &= ~bit;
      cols[c]! &= ~bit;
      boxes[b]! &= ~bit;
    }
    g[best] = 0;
    return false;
  };
  solve();
  return found;
}

export function generate(rng: () => number, difficulty: Difficulty = 'normal'): { puzzle: number[]; solution: number[] } {
  const solution = new Array<number>(81).fill(0);
  countSolutions(new Array<number>(81).fill(0), 1, solution, rng);
  const puzzle = solution.slice();
  const order = Array.from({ length: 81 }, (_, i) => i);
  for (let k = order.length - 1; k > 0; k--) {
    const j = Math.floor(rng() * (k + 1));
    [order[k], order[j]] = [order[j]!, order[k]!];
  }
  let clues = 81;
  const target = TUNING[difficulty].clues;
  for (const i of order) {
    if (clues <= target) break;
    const keep = puzzle[i]!;
    puzzle[i] = 0;
    if (countSolutions(puzzle, 2) !== 1) puzzle[i] = keep;
    else clues--;
  }
  return { puzzle, solution };
}

export interface SudokuState {
  given: boolean[];
  values: number[];
  solution: number[];
  notes: number[]; // bitmask of pencil marks per cell
  selected: number;
  notesMode: boolean;
  mistakes: number;
  /** Cells the player filled wrongly; shown in red until changed. */
  wrong: boolean[];
  score: number;
  time: number;
  hints: number;
  done: boolean;
  failed: boolean;
  difficulty: Difficulty;
  /** Cells that already earned points, so undo-and-retype can't score twice. */
  scored: boolean[];
  history: { i: number; value: number; notes: number; wrong: boolean; hint?: boolean }[];
}

export function createSudokuState(rng: () => number, difficulty: Difficulty = 'normal'): SudokuState {
  const { puzzle, solution } = generate(rng, difficulty);
  return {
    given: puzzle.map((v) => v !== 0),
    values: puzzle,
    solution,
    notes: new Array<number>(81).fill(0),
    selected: puzzle.indexOf(0),
    notesMode: false,
    mistakes: 0,
    wrong: new Array<boolean>(81).fill(false),
    score: 0,
    time: 0,
    hints: 0,
    done: false,
    failed: false,
    difficulty,
    scored: new Array<boolean>(81).fill(false),
    history: [],
  };
}

export type EnterResult = 'none' | 'note' | 'correct' | 'wrong' | 'solved' | 'failed' | 'cleared';

const remember = (s: SudokuState, i: number, hint = false) =>
  s.history.push({ i, value: s.values[i]!, notes: s.notes[i]!, wrong: s.wrong[i]!, hint });

/** How many of each digit are correctly placed (to grey out finished numbers). */
export const placedCount = (s: SudokuState, v: number) =>
  s.values.filter((x, i) => x === v && x === s.solution[i]).length;

export function finishBonus(s: SudokuState): number {
  return Math.round(Math.max(200, 1800 - s.time) * TUNING[s.difficulty].bonus);
}

/** Put digit v (1–9) in the selected cell, or toggle it as a note. 0 clears. */
export function enter(s: SudokuState, v: number): EnterResult {
  const i = s.selected;
  if (s.done || s.failed || i < 0 || s.given[i]) return 'none';
  if (v === 0) {
    if (!s.values[i] && !s.notes[i]) return 'none';
    remember(s, i);
    s.values[i] = 0;
    s.notes[i] = 0;
    s.wrong[i] = false;
    return 'cleared';
  }
  if (s.values[i] && !s.wrong[i]) return 'none'; // a correct number stays
  if (s.notesMode) {
    remember(s, i);
    s.values[i] = 0;
    s.wrong[i] = false;
    s.notes[i]! ^= 1 << v;
    return 'note';
  }
  if (s.values[i] === v) return 'none';
  remember(s, i);
  s.values[i] = v;
  s.notes[i] = 0;
  if (v !== s.solution[i]) {
    s.wrong[i] = true;
    s.mistakes++;
    if (s.mistakes >= MAX_MISTAKES) {
      s.failed = true;
      return 'failed';
    }
    return 'wrong';
  }
  s.wrong[i] = false;
  if (!s.scored[i]) s.score += TUNING[s.difficulty].cellPoints;
  s.scored[i] = true;
  // Clear this digit from notes in the same row, column and box.
  for (const p of PEERS[i]!) s.notes[p]! &= ~(1 << v);
  return checkSolved(s) ? 'solved' : 'correct';
}

function checkSolved(s: SudokuState): boolean {
  if (s.values.every((v, i) => v === s.solution[i])) {
    s.done = true;
    s.score += finishBonus(s);
    return true;
  }
  return false;
}

/** Fill the selected cell (or the first empty one) with its answer, for no points. */
export function hint(s: SudokuState): number {
  if (s.done || s.failed) return -1;
  let i = s.selected;
  if (i < 0 || s.given[i] || (s.values[i] === s.solution[i] && s.values[i])) {
    i = s.values.findIndex((v, k) => v !== s.solution[k]);
  }
  if (i < 0) return -1;
  remember(s, i, true);
  s.values[i] = s.solution[i]!;
  s.notes[i] = 0;
  s.wrong[i] = false;
  s.given[i] = true; // hinted cells are locked like clues
  s.hints++;
  s.selected = i;
  for (const p of PEERS[i]!) s.notes[p]! &= ~(1 << s.values[i]!);
  checkSolved(s);
  return i;
}

/** Undo the last change to a cell (mistakes and points stay). */
export function undo(s: SudokuState): boolean {
  const h = s.history.pop();
  if (!h || s.done || s.failed) return false;
  if (h.hint) return undo(s); // hints are permanent
  s.values[h.i] = h.value;
  s.notes[h.i] = h.notes;
  s.wrong[h.i] = h.wrong;
  s.selected = h.i;
  return true;
}
