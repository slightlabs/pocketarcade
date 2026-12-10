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
  /** Cells outside the field's shape: not part of the game. */
  hole: boolean[];
  /** Hearts left: a mine costs one; the game is lost at none. */
  lives: number;
  /** Mines stepped on (with hearts to spare). */
  hits: number;
}

export function createMinesState(rng: () => number, difficulty: Difficulty = 'normal', field?: { cols: number; rows: number; mines: number; hole: boolean[]; lives: number }): MinesState {
  const { cols, rows, mines } = field ?? SIZES[difficulty];
  const n = cols * rows;
  return {
    hole: field?.hole ?? new Array<boolean>(n).fill(false),
    lives: field?.lives ?? 1,
    hits: 0,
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

export function neighbours(s: Pick<MinesState, 'cols' | 'rows'> & { hole?: boolean[] }, i: number): number[] {
  const c = i % s.cols;
  const r = Math.floor(i / s.cols);
  const out: number[] = [];
  for (let dr = -1; dr <= 1; dr++)
    for (let dc = -1; dc <= 1; dc++) {
      if (!dr && !dc) continue;
      const cc = c + dc;
      const rr = r + dr;
      if (cc >= 0 && cc < s.cols && rr >= 0 && rr < s.rows && !s.hole?.[rr * s.cols + cc]) out.push(rr * s.cols + cc);
    }
  return out;
}

/** Lay mines anywhere except the first cell and its neighbours. */
function layMines(s: MinesState, safe: number): void {
  const keepClear = new Set([safe, ...neighbours(s, safe)]);
  const spots = s.mine.map((_, i) => i).filter((i) => !keepClear.has(i) && !s.hole[i]);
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

export type RevealResult = { opened: number[]; boom: boolean; won: boolean; /** A mine cost a heart but the game goes on. */ hit?: boolean };

/** Reveal a cell (or chord a number). */
export function reveal(s: MinesState, i: number): RevealResult {
  const none: RevealResult = { opened: [], boom: false, won: false };
  if (s.lost || s.won || s.flag[i] || s.hole[i]) return none;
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
  if (s.mine[i] && s.lives > 1) {
    // A heart absorbs it: the mine is marked and play goes on.
    s.lives--;
    s.hits++;
    s.flag[i] = true;
    return { opened: [], boom: false, won: false, hit: true };
  }
  if (s.mine[i]) {
    s.lives = 0;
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
  const safeLeft = s.open.filter((o, k) => !o && !s.mine[k] && !s.hole[k]).length;
  if (safeLeft === 0) {
    s.won = true;
    s.score += timeBonus(s);
    s.mine.forEach((m, k) => (s.flag[k] = m));
  }
  return { opened, boom: false, won: s.won };
}

export function toggleFlag(s: MinesState, i: number): boolean {
  if (s.lost || s.won || s.open[i] || s.hole[i]) return false;
  s.flag[i] = !s.flag[i];
  return true;
}

// ---------------------------------------------------------------- Minefield Tour

export type Shape = 'rect' | 'diamond' | 'cross' | 'ring' | 'heart';
export interface Field {
  shape: Shape;
  cols: number;
  rows: number;
  /** Share of the field's cells that hide mines. */
  density: number;
}
export const FIELDS: Field[] = [
  { shape: 'rect', cols: 8, rows: 9, density: 0.11 },
  { shape: 'diamond', cols: 9, rows: 11, density: 0.12 },
  { shape: 'cross', cols: 9, rows: 11, density: 0.13 },
  { shape: 'rect', cols: 9, rows: 12, density: 0.14 },
  { shape: 'heart', cols: 11, rows: 11, density: 0.13 },
  { shape: 'ring', cols: 11, rows: 13, density: 0.14 },
  { shape: 'diamond', cols: 11, rows: 13, density: 0.15 },
  { shape: 'cross', cols: 11, rows: 14, density: 0.15 },
  { shape: 'rect', cols: 10, rows: 14, density: 0.16 },
  { shape: 'heart', cols: 12, rows: 13, density: 0.16 },
  { shape: 'ring', cols: 12, rows: 15, density: 0.17 },
  { shape: 'diamond', cols: 12, rows: 15, density: 0.17 },
  { shape: 'cross', cols: 12, rows: 16, density: 0.18 },
  { shape: 'heart', cols: 12, rows: 15, density: 0.19 },
  { shape: 'rect', cols: 12, rows: 17, density: 0.2 },
];
export const TOUR_LIVES = 3;

/** Which cells lie outside a shape. */
export function shapeHoles(f: Pick<Field, 'shape' | 'cols' | 'rows'>): boolean[] {
  const { cols, rows } = f;
  const out: boolean[] = [];
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      // Cell centre in -1..1 across the field.
      const x = ((c + 0.5) / cols) * 2 - 1;
      const y = ((r + 0.5) / rows) * 2 - 1;
      let hole = false;
      if (f.shape === 'diamond') hole = Math.abs(x) + Math.abs(y) > 1.12;
      else if (f.shape === 'cross') hole = Math.abs(x) > 0.36 && Math.abs(y) > 0.36;
      else if (f.shape === 'ring') hole = Math.hypot(x, y) < 0.34 || Math.hypot(x, y) > 1.08;
      else if (f.shape === 'heart') {
        // The classic heart curve, flipped so the point is at the bottom.
        const hx = x * 1.25;
        const hy = -y * 1.25 + 0.25;
        hole = (hx * hx + hy * hy - 1) ** 3 - hx * hx * hy ** 3 > 0;
      }
      out.push(hole);
    }
  return out;
}

export function fieldSetup(i: number) {
  const f = FIELDS[i]!;
  const hole = shapeHoles(f);
  const open = hole.filter((h) => !h).length;
  return { cols: f.cols, rows: f.rows, mines: Math.round(open * f.density), hole, lives: TOUR_LIVES };
}
/** The daily field: a 10×14 board with three hearts. */
export function dailySetup() {
  const hole = new Array<boolean>(140).fill(false);
  return { cols: 10, rows: 14, mines: 24, hole, lives: TOUR_LIVES };
}
