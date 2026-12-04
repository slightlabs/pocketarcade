/**
 * Block Fit rules (block-placement puzzle).
 *
 * - An 8×8 board and a tray of three shapes. Drag a shape onto the board; it
 *   can't be turned. When all three are placed you get three new ones.
 * - Filling a whole row or column clears it. Rows and columns clear together.
 * - Points: 1 per block placed; clearing L lines at once scores 80, 240, 480…
 *   (80 × L(L+1)/2), multiplied by your combo. The combo grows with each
 *   placement that clears and resets after three placements without a clear.
 * - The game ends when none of the shapes in the tray fit anywhere.
 */
import type { Difficulty } from '../shared/difficulty';

export const SIZE = 8;
export const COLORS = 7;

/** Shapes as lists of [col, row] cells, top-left at 0,0. */
export const SHAPES: { cells: [number, number][]; weight: number; size: 'small' | 'mid' | 'big' }[] = [
  { cells: [[0, 0]], weight: 2, size: 'small' },
  { cells: [[0, 0], [1, 0]], weight: 3, size: 'small' },
  { cells: [[0, 0], [0, 1]], weight: 3, size: 'small' },
  { cells: [[0, 0], [1, 0], [2, 0]], weight: 3, size: 'mid' },
  { cells: [[0, 0], [0, 1], [0, 2]], weight: 3, size: 'mid' },
  { cells: [[0, 0], [1, 0], [0, 1]], weight: 2, size: 'small' },
  { cells: [[0, 0], [1, 0], [1, 1]], weight: 2, size: 'small' },
  { cells: [[0, 0], [0, 1], [1, 1]], weight: 2, size: 'small' },
  { cells: [[1, 0], [0, 1], [1, 1]], weight: 2, size: 'small' },
  { cells: [[0, 0], [1, 0], [0, 1], [1, 1]], weight: 3, size: 'mid' },
  { cells: [[0, 0], [1, 0], [2, 0], [3, 0]], weight: 2, size: 'mid' },
  { cells: [[0, 0], [0, 1], [0, 2], [0, 3]], weight: 2, size: 'mid' },
  { cells: [[0, 0], [1, 0], [2, 0], [1, 1]], weight: 2, size: 'mid' },
  { cells: [[1, 0], [0, 1], [1, 1], [2, 1]], weight: 2, size: 'mid' },
  { cells: [[0, 0], [0, 1], [0, 2], [1, 2]], weight: 2, size: 'mid' },
  { cells: [[0, 0], [1, 0], [2, 0], [0, 1]], weight: 2, size: 'mid' },
  { cells: [[0, 0], [1, 0], [1, 1], [2, 1]], weight: 1, size: 'mid' },
  { cells: [[1, 0], [2, 0], [0, 1], [1, 1]], weight: 1, size: 'mid' },
  { cells: [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0]], weight: 1, size: 'big' },
  { cells: [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4]], weight: 1, size: 'big' },
  { cells: [[0, 0], [1, 0], [2, 0], [0, 1], [0, 2]], weight: 1, size: 'big' },
  { cells: [[0, 0], [1, 0], [2, 0], [2, 1], [2, 2]], weight: 1, size: 'big' },
  { cells: [[0, 0], [1, 0], [0, 1], [1, 1], [0, 2], [1, 2]], weight: 1, size: 'big' },
  { cells: [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1]], weight: 1, size: 'big' },
  { cells: [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1], [0, 2], [1, 2], [2, 2]], weight: 1, size: 'big' },
];

export const TUNING: Record<Difficulty, { big: number; small: number; guarantee: boolean }> = {
  easy: { big: 0.5, small: 1.6, guarantee: true },
  normal: { big: 1, small: 1, guarantee: true },
  hard: { big: 1.8, small: 0.6, guarantee: false },
};

export interface Piece {
  shape: number;
  color: number;
}

export interface FitState {
  board: number[]; // 0 = empty, 1..COLORS
  tray: (Piece | null)[];
  score: number;
  combo: number;
  sinceClear: number;
  lines: number;
  over: boolean;
  difficulty: Difficulty;
  rng: () => number;
}

export interface PlaceResult {
  rows: number[];
  cols: number[];
  cleared: number[]; // board indices cleared
  points: number;
  combo: number;
}

export const cellsOf = (p: Piece) => SHAPES[p.shape]!.cells;
export const extent = (p: Piece) => {
  const c = cellsOf(p);
  return { w: Math.max(...c.map(([x]) => x)) + 1, h: Math.max(...c.map(([, y]) => y)) + 1 };
};

export function canPlace(board: number[], p: Piece, col: number, row: number): boolean {
  return cellsOf(p).every(([x, y]) => {
    const c = col + x;
    const r = row + y;
    return c >= 0 && c < SIZE && r >= 0 && r < SIZE && board[r * SIZE + c] === 0;
  });
}

export function fitsAnywhere(board: number[], p: Piece): boolean {
  for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) if (canPlace(board, p, c, r)) return true;
  return false;
}

/** Rows and columns that would be full after placing (for the preview highlight). */
export function wouldClear(board: number[], p: Piece, col: number, row: number): { rows: number[]; cols: number[] } {
  const b = board.slice();
  for (const [x, y] of cellsOf(p)) b[(row + y) * SIZE + col + x] = p.color;
  return fullLines(b);
}

function fullLines(b: number[]): { rows: number[]; cols: number[] } {
  const rows: number[] = [];
  const cols: number[] = [];
  for (let i = 0; i < SIZE; i++) {
    let row = true;
    let col = true;
    for (let j = 0; j < SIZE; j++) {
      if (!b[i * SIZE + j]) row = false;
      if (!b[j * SIZE + i]) col = false;
    }
    if (row) rows.push(i);
    if (col) cols.push(i);
  }
  return { rows, cols };
}

function pickShape(s: FitState): number {
  const t = TUNING[s.difficulty];
  const weights = SHAPES.map((sh) => sh.weight * (sh.size === 'big' ? t.big : sh.size === 'small' ? t.small : 1));
  let n = s.rng() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < weights.length; i++) {
    n -= weights[i]!;
    if (n <= 0) return i;
  }
  return 0;
}

function refillTray(s: FitState): void {
  for (let attempt = 0; attempt < 30; attempt++) {
    s.tray = [0, 1, 2].map(() => ({ shape: pickShape(s), color: 1 + Math.floor(s.rng() * COLORS) }));
    // On Easy/Normal make sure at least one new shape can go somewhere.
    if (!TUNING[s.difficulty].guarantee || s.tray.some((p) => p && fitsAnywhere(s.board, p))) return;
  }
}

export function createFitState(rng: () => number, difficulty: Difficulty = 'normal'): FitState {
  const s: FitState = {
    board: new Array<number>(SIZE * SIZE).fill(0),
    tray: [],
    score: 0,
    combo: 0,
    sinceClear: 0,
    lines: 0,
    over: false,
    difficulty,
    rng,
  };
  refillTray(s);
  return s;
}

/** Place tray piece `slot` at col,row. Returns what happened, or null if it doesn't fit. */
export function place(s: FitState, slot: number, col: number, row: number): PlaceResult | null {
  const p = s.tray[slot];
  if (s.over || !p || !canPlace(s.board, p, col, row)) return null;
  const cells = cellsOf(p);
  for (const [x, y] of cells) s.board[(row + y) * SIZE + col + x] = p.color;
  s.tray[slot] = null;
  let points = cells.length;

  const { rows, cols } = fullLines(s.board);
  const lines = rows.length + cols.length;
  const cleared = new Set<number>();
  for (const r of rows) for (let c = 0; c < SIZE; c++) cleared.add(r * SIZE + c);
  for (const c of cols) for (let r = 0; r < SIZE; r++) cleared.add(r * SIZE + c);
  if (lines > 0) {
    s.combo += 1;
    s.sinceClear = 0;
    points += ((80 * lines * (lines + 1)) / 2) * s.combo;
    s.lines += lines;
    for (const i of cleared) s.board[i] = 0;
  } else {
    s.sinceClear += 1;
    if (s.sinceClear >= 3) s.combo = 0;
  }
  s.score += points;

  if (s.tray.every((t) => t === null)) refillTray(s);
  s.over = !s.tray.some((t) => t && fitsAnywhere(s.board, t));
  return { rows, cols, cleared: [...cleared], points, combo: lines > 0 ? s.combo : 0 };
}
