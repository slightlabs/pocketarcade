/**
 * Mines rules (classic mine-sweeping puzzle).
 *
 * - Hidden mines on a grid. Reveal a cell: a number tells how many of its
 *   eight neighbours are mines; a zero opens its neighbours automatically.
 * - Flag cells you think are mines. Tapping a number whose flags are all
 *   placed opens the rest of its neighbours ("chording").
 * - The first reveal is always safe and opens an area.
 * - Points: 1 / 2 / 3 per cell revealed (by level); clearing the board adds
 *   a time bonus. Revealing a mine ends the game.
 */
import type { Difficulty } from '../shared/difficulty';

export const SIZES: Record<Difficulty, { cols: number; rows: number; mines: number; perCell: number; bonus: number }> = {
  easy: { cols: 9, rows: 11, mines: 12, perCell: 1, bonus: 1 },
  normal: { cols: 10, rows: 14, mines: 24, perCell: 2, bonus: 2 },
  hard: { cols: 12, rows: 17, mines: 42, perCell: 3, bonus: 4 },
};

export interface MinesState {
  cols: number;
  rows: number;
  mines: number;
  mine: boolean[];
  count: number[];
  open: boolean[];
  flag: boolean[];
  started: boolean;
  lost: boolean;
  won: boolean;
  /** The mine that went off. */
  boom: number;
  score: number;
  time: number;
  difficulty: Difficulty;
  rng: () => number;
}

export function createMinesState(rng: () => number, difficulty: Difficulty = 'normal'): MinesState {
  const { cols, rows, mines } = SIZES[difficulty];
  const n = cols * rows;
  return {
    cols,
    rows,
    mines,
    mine: new Array<boolean>(n).fill(false),
    count: new Array<number>(n).fill(0),
    open: new Array<boolean>(n).fill(false),
    flag: new Array<boolean>(n).fill(false),
    started: false,
    lost: false,
    won: false,
    boom: -1,
    score: 0,
    time: 0,
    difficulty,
    rng,
  };
}

export function neighbours(s: Pick<MinesState, 'cols' | 'rows'>, i: number): number[] {
  const c = i % s.cols;
  const r = Math.floor(i / s.cols);
  const out: number[] = [];
  for (let dr = -1; dr <= 1; dr++)
    for (let dc = -1; dc <= 1; dc++) {
      if (!dr && !dc) continue;
      const cc = c + dc;
      const rr = r + dr;
      if (cc >= 0 && cc < s.cols && rr >= 0 && rr < s.rows) out.push(rr * s.cols + cc);
    }
  return out;
}

/** Lay mines anywhere except the first cell and its neighbours. */
function layMines(s: MinesState, safe: number): void {
  const keepClear = new Set([safe, ...neighbours(s, safe)]);
  const spots = s.mine.map((_, i) => i).filter((i) => !keepClear.has(i));
  for (let k = 0; k < s.mines; k++) {
    const j = k + Math.floor(s.rng() * (spots.length - k));
    [spots[k], spots[j]] = [spots[j]!, spots[k]!];
    s.mine[spots[k]!] = true;
  }
  s.count = s.mine.map((_, i) => neighbours(s, i).filter((j) => s.mine[j]).length);
  s.started = true;
}

export const flagsLeft = (s: MinesState) => s.mines - s.flag.filter(Boolean).length;

export function timeBonus(s: MinesState): number {
  return Math.round(Math.max(50, 600 - s.time) * SIZES[s.difficulty].bonus);
}

export type RevealResult = { opened: number[]; boom: boolean; won: boolean };

/** Reveal a cell (or chord a number). */
export function reveal(s: MinesState, i: number): RevealResult {
  const none: RevealResult = { opened: [], boom: false, won: false };
  if (s.lost || s.won || s.flag[i]) return none;
  if (!s.started) layMines(s, i);
  if (s.open[i]) {
    // Chord: open the unflagged neighbours once enough flags surround a number.
    const ns = neighbours(s, i);
    if (!s.count[i] || ns.filter((j) => s.flag[j]).length !== s.count[i]) return none;
    const res: RevealResult = { opened: [], boom: false, won: false };
    for (const j of ns) {
      if (s.open[j] || s.flag[j]) continue;
      const r = reveal(s, j);
      res.opened.push(...r.opened);
      res.boom ||= r.boom;
      res.won ||= r.won;
    }
    return res;
  }
  if (s.mine[i]) {
    s.lost = true;
    s.boom = i;
    s.open[i] = true;
    return { opened: [i], boom: true, won: false };
  }
  const opened: number[] = [];
  const stack = [i];
  while (stack.length) {
    const j = stack.pop()!;
    if (s.open[j] || s.flag[j]) continue;
    s.open[j] = true;
    opened.push(j);
    if (s.count[j] === 0) for (const k of neighbours(s, j)) if (!s.open[k]) stack.push(k);
  }
  s.score += opened.length * SIZES[s.difficulty].perCell;
  const safeLeft = s.open.filter((o, k) => !o && !s.mine[k]).length;
  if (safeLeft === 0) {
    s.won = true;
    s.score += timeBonus(s);
    s.mine.forEach((m, k) => (s.flag[k] = m));
  }
  return { opened, boom: false, won: s.won };
}

export function toggleFlag(s: MinesState, i: number): boolean {
  if (s.lost || s.won || s.open[i]) return false;
  s.flag[i] = !s.flag[i];
  return true;
}
