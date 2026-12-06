/**
 * Dots and boxes (public domain) on a grid of R × C boxes.
 *
 * - Players take turns drawing one line between neighbouring dots.
 * - Completing the fourth side of a box claims it and earns another move.
 * - When every line is drawn, the player with more boxes wins.
 * - Lines are numbered: horizontals first, row by row ((R + 1) × C), then
 *   verticals (R × (C + 1)).
 * - Points for beating the computer: 100 / 200 / 400 by level plus 10 per
 *   box. A draw scores 50.
 */
import type { Difficulty } from '../shared/difficulty';

export type Player = 1 | 2;
export const R = 5;
export const C = 5;
export const H_LINES = (R + 1) * C;
export const LINES = H_LINES + R * (C + 1);
export const WIN_POINTS: Record<Difficulty, number> = { easy: 100, normal: 200, hard: 400 };
export const DRAW_POINTS = 50;

export interface Board {
  lines: number[]; // 0 or the player who drew it
  boxes: number[]; // 0 or owner
  turn: Player;
  score: [number, number];
  last: number;
}

export const other = (p: Player): Player => (p === 1 ? 2 : 1);
export const hLine = (r: number, c: number) => r * C + c;
export const vLine = (r: number, c: number) => H_LINES + r * (C + 1) + c;

/** The four lines around box (r, c). */
export const sides = (box: number): number[] => {
  const r = Math.floor(box / C);
  const c = box % C;
  return [hLine(r, c), hLine(r + 1, c), vLine(r, c), vLine(r, c + 1)];
};

/** Boxes (one or two) that a line borders. */
export function boxesOf(line: number): number[] {
  const out: number[] = [];
  if (line < H_LINES) {
    const r = Math.floor(line / C);
    const c = line % C;
    if (r > 0) out.push((r - 1) * C + c);
    if (r < R) out.push(r * C + c);
  } else {
    const k = line - H_LINES;
    const r = Math.floor(k / (C + 1));
    const c = k % (C + 1);
    if (c > 0) out.push(r * C + c - 1);
    if (c < C) out.push(r * C + c);
  }
  return out;
}

export function newBoard(): Board {
  return { lines: new Array<number>(LINES).fill(0), boxes: new Array<number>(R * C).fill(0), turn: 1, score: [0, 0], last: -1 };
}

export const cloneBoard = (b: Board): Board => ({ ...b, lines: [...b.lines], boxes: [...b.boxes], score: [b.score[0], b.score[1]] });
export const sidesDrawn = (b: Board, box: number) => sides(box).filter((l) => b.lines[l]).length;
export const openLines = (b: Board) => b.lines.flatMap((v, i) => (v ? [] : [i]));
export const over = (b: Board) => b.lines.every(Boolean);

/** Draw a line; returns how many boxes it completed (the mover goes again if any). */
export function draw(b: Board, line: number): number {
  const p = b.turn;
  b.lines[line] = p;
  b.last = line;
  let made = 0;
  for (const box of boxesOf(line))
    if (sidesDrawn(b, box) === 4) {
      b.boxes[box] = p;
      b.score[p - 1] = b.score[p - 1]! + 1;
      made++;
    }
  if (!made) b.turn = other(p);
  return made;
}

/** Lines that complete a box right now. */
export const capturing = (b: Board) => openLines(b).filter((l) => boxesOf(l).some((x) => sidesDrawn(b, x) === 3));

/** Lines that don't hand the opponent a box (no box reaches three sides). */
export const safe = (b: Board) => openLines(b).filter((l) => boxesOf(l).every((x) => sidesDrawn(b, x) < 2));

/** Boxes the opponent could take greedily after we draw `line` (ending our turn). */
function giveaway(b: Board, line: number): number {
  const t = cloneBoard(b);
  if (draw(t, line)) return -1; // it captured: not a sacrifice
  let n = 0;
  for (;;) {
    const cap = capturing(t);
    if (!cap.length) return n;
    n += draw(t, cap[0]!);
  }
}

/** Take every box on offer; returns the board after and how many were taken. */
function greedy(b: Board): { t: Board; total: number } {
  const t = cloneBoard(b);
  let total = 0;
  for (;;) {
    const c = capturing(t);
    if (!c.length) return { t, total };
    total += draw(t, c[0]!);
  }
}

/**
 * Double-dealing (Hard): with exactly two boxes left to take, no safe lines
 * anywhere, and only long chains (three or more) left to open afterwards,
 * hand those two over with one line. The opponent takes them and then has
 * to open a long chain for us.
 */
export function doubleDeal(b: Board): number | null {
  if (safe(b).length) return null;
  const { t, total } = greedy(b);
  if (total !== 2 || over(t)) return null;
  const after = openLines(t).map((l) => giveaway(t, l));
  if (Math.min(...after) < 3) return null;
  const cap = capturing(b);
  for (const l of openLines(b)) if (!cap.includes(l) && giveaway(b, l) === 2) return l;
  return null;
}

export function bestLine(b: Board, level: Difficulty, rng: () => number): number {
  const pick = <T>(xs: T[]) => xs[Math.floor(rng() * xs.length)]!;
  const open = openLines(b);
  const cap = capturing(b);
  const mistake = level === 'easy' ? 0.35 : level === 'normal' ? 0.08 : 0;
  if (cap.length && rng() >= mistake / 2) {
    if (level === 'hard') {
      const dd = doubleDeal(b);
      if (dd !== null) return dd;
    }
    return pick(cap);
  }
  const ok = safe(b);
  if (ok.length && rng() >= mistake) return pick(ok);
  if (rng() < mistake) return pick(open);
  // Everything gives something away: give the least.
  let best = open[0]!;
  let bestN = Infinity;
  for (const l of open) {
    const n = giveaway(b, l);
    if (n >= 0 && n < bestN) {
      bestN = n;
      best = l;
    }
  }
  return best;
}

export const winPoints = (b: Board, p: Player, level: Difficulty) => WIN_POINTS[level] + 10 * b.score[p - 1]!;
