/**
 * Four in a Row rules: drop discs into a 7×6 grid; the first to line up four
 * (across, down or diagonally) wins. A full board is a draw.
 *
 * Against the computer a run is a streak: each win scores, a draw scores a
 * little, and the run ends at your first loss. Points for a win: 100 / 200 /
 * 400 by level, plus 5 for every empty square left. Draw: 50.
 */
export const COLS = 7;
export const ROWS = 6;
export type Player = 1 | 2;
export type Cell = 0 | Player;
export type Level = 'easy' | 'normal' | 'hard';

export const WIN_POINTS: Record<Level, number> = { easy: 100, normal: 200, hard: 400 };
export const DRAW_POINTS = 50;
export const DEPTH: Record<Level, number> = { easy: 2, normal: 4, hard: 6 };

export interface Board {
  /** cells[row * COLS + col]; row 0 is the top. */
  cells: Cell[];
  turn: Player;
  moves: number;
  winner: Player | 0;
  draw: boolean;
  /** The four (or more) winning squares. */
  line: number[];
}

export const newBoard = (first: Player = 1): Board => ({ cells: new Array<Cell>(COLS * ROWS).fill(0), turn: first, moves: 0, winner: 0, draw: false, line: [] });
export const cloneBoard = (b: Board): Board => ({ ...b, cells: [...b.cells], line: [...b.line] });

export const canDrop = (b: Board, col: number) => !b.winner && !b.draw && col >= 0 && col < COLS && b.cells[col] === 0;
export const validCols = (b: Board) => [3, 2, 4, 1, 5, 0, 6].filter((c) => canDrop(b, c));

/** Lowest empty row in a column, or -1. */
export function landingRow(b: Board, col: number): number {
  for (let r = ROWS - 1; r >= 0; r--) if (b.cells[r * COLS + col] === 0) return r;
  return -1;
}

const DIRS = [
  [0, 1],
  [1, 0],
  [1, 1],
  [1, -1],
];

/** The line through (r, c) for `p`, if it is four or more long. */
function lineAt(cells: Cell[], r: number, c: number, p: Player): number[] {
  for (const [dr, dc] of DIRS) {
    const line = [r * COLS + c];
    for (const s of [1, -1]) {
      let rr = r + dr! * s;
      let cc = c + dc! * s;
      while (rr >= 0 && rr < ROWS && cc >= 0 && cc < COLS && cells[rr * COLS + cc] === p) {
        line.push(rr * COLS + cc);
        rr += dr! * s;
        cc += dc! * s;
      }
    }
    if (line.length >= 4) return line;
  }
  return [];
}

/** Drop the current player's disc. Returns the row it landed in, or -1. */
export function drop(b: Board, col: number): number {
  if (!canDrop(b, col)) return -1;
  const r = landingRow(b, col);
  const p = b.turn;
  b.cells[r * COLS + col] = p;
  b.moves++;
  const line = lineAt(b.cells, r, col, p);
  if (line.length) {
    b.winner = p;
    b.line = line;
  } else if (b.moves >= COLS * ROWS) b.draw = true;
  else b.turn = p === 1 ? 2 : 1;
  return r;
}

/** Heuristic: windows of four that one side could still complete. */
export function evaluate(cells: Cell[], me: Player): number {
  const them: Player = me === 1 ? 2 : 1;
  let score = 0;
  for (let r = 0; r < ROWS; r++) if (cells[r * COLS + 3] === me) score += 3;
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++)
      for (const [dr, dc] of DIRS) {
        const er = r + dr! * 3;
        const ec = c + dc! * 3;
        if (er < 0 || er >= ROWS || ec < 0 || ec >= COLS) continue;
        let mine = 0;
        let theirs = 0;
        for (let k = 0; k < 4; k++) {
          const v = cells[(r + dr! * k) * COLS + c + dc! * k];
          if (v === me) mine++;
          else if (v === them) theirs++;
        }
        if (mine && theirs) continue;
        if (mine === 3) score += 5;
        else if (mine === 2) score += 2;
        if (theirs === 3) score -= 4;
      }
  return score;
}

function search(b: Board, depth: number, alpha: number, beta: number, me: Player): number {
  if (b.winner) return b.winner === me ? 100000 + depth : -100000 - depth;
  if (b.draw) return 0;
  if (depth === 0) return evaluate(b.cells, me);
  const maximizing = b.turn === me;
  let best = maximizing ? -Infinity : Infinity;
  for (const c of validCols(b)) {
    const next = cloneBoard(b);
    drop(next, c);
    const v = search(next, depth - 1, alpha, beta, me);
    if (maximizing) {
      best = Math.max(best, v);
      alpha = Math.max(alpha, v);
    } else {
      best = Math.min(best, v);
      beta = Math.min(beta, v);
    }
    if (beta <= alpha) break;
  }
  return best;
}

/** The computer's column. Easy also blunders now and then. */
export function bestMove(b: Board, level: Level, rng: () => number): number {
  const me = b.turn;
  const cols = validCols(b);
  if (level === 'easy' && rng() < 0.3) return cols[Math.floor(rng() * cols.length)]!;
  let best = cols[0]!;
  let bestV = -Infinity;
  for (const c of cols) {
    const next = cloneBoard(b);
    drop(next, c);
    // A little noise breaks ties so games differ.
    const v = search(next, DEPTH[level] - 1, -Infinity, Infinity, me) + rng() * 0.5;
    if (v > bestV) {
      bestV = v;
      best = c;
    }
  }
  return best;
}

export function winPoints(b: Board, level: Level): number {
  return WIN_POINTS[level] + 5 * (COLS * ROWS - b.moves);
}
