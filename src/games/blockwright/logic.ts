import { shuffle } from '../shared/iq/rules';

/**
 * Blockwright: stack blocks so the model throws the shadows shown, using as few as you can.
 * A model is a grid of tower heights, `h[y][x]`. Its front shadow is the tallest tower in each
 * column; its side shadow is the tallest in each row; its top shadow is where any tower stands.
 */
export type Heights = number[][];

export interface Puzzle {
  n: number;
  max: number;
  front: number[];
  side: number[];
  /** Cells you may build on. */
  site: boolean[][];
  /** Whether every cell of the site must have a block (the top shadow is given). */
  top: boolean;
  /** The fewest blocks that work, and one way to place the towers that matter. */
  par: number;
  peaks: { x: number; y: number; h: number }[];
}

export const frontOf = (h: Heights) => h[0]!.map((_, x) => Math.max(...h.map((row) => row[x]!)));
export const sideOf = (h: Heights) => h.map((row) => Math.max(...row));
export const count = (h: Heights) => h.flat().reduce((a, b) => a + b, 0);

export function matches(p: Puzzle, h: Heights): boolean {
  return (
    frontOf(h).join() === p.front.join() &&
    sideOf(h).join() === p.side.join() &&
    h.every((row, y) => row.every((v, x) => (v === 0 || p.site[y]![x]!) && (!p.top || !p.site[y]![x] || v > 0)))
  );
}

/**
 * The fewest blocks. A tower can serve its column and its row at once only if both need the same
 * height, so pair up columns and rows of each height as fully as possible; the rest need their own tower.
 */
export function fewest(front: number[], side: number[], site: boolean[][], top: boolean): Pick<Puzzle, 'par' | 'peaks'> {
  const rowOf: number[] = side.map(() => -1); // row -> the column paired with it
  const augment = (x: number, seen: Set<number>): boolean => {
    for (let y = 0; y < side.length; y++) {
      if (!site[y]![x] || side[y] !== front[x] || seen.has(y)) continue;
      seen.add(y);
      if (rowOf[y]! < 0 || augment(rowOf[y]!, seen)) {
        rowOf[y] = x;
        return true;
      }
    }
    return false;
  };
  front.forEach((f, x) => f > 0 && augment(x, new Set()));
  const peaks: Puzzle['peaks'] = [];
  const paired = new Set<number>();
  rowOf.forEach((x, y) => {
    if (x < 0) return;
    paired.add(x);
    peaks.push({ x, y, h: side[y]! });
  });
  front.forEach((h, x) => {
    if (h > 0 && !paired.has(x)) peaks.push({ x, y: side.findIndex((s, y) => s >= h && site[y]![x]!), h });
  });
  side.forEach((h, y) => {
    if (h > 0 && rowOf[y]! < 0) peaks.push({ x: front.findIndex((f, x) => f >= h && site[y]![x]!), y, h });
  });
  const base = top ? site.flat().filter(Boolean).length : 0;
  return { peaks, par: base + peaks.reduce((a, p) => a + p.h - (top ? 1 : 0), 0) };
}

export interface Band {
  n: number;
  max: number;
  top: boolean;
  /** Share of cells that can be built on. */
  fill: number;
}
export function bandFor(level: number): Band {
  if (level < 5) return { n: 3, max: 3, top: true, fill: 0.8 };
  if (level < 11) return { n: 4, max: 4, top: true, fill: 0.75 };
  if (level < 15) return { n: 4, max: 4, top: false, fill: 1 };
  if (level < 20) return { n: 4, max: 4, top: false, fill: 0.65 };
  if (level < 25) return { n: 5, max: 4, top: true, fill: 0.7 };
  return { n: 5, max: 5, top: false, fill: 0.6 };
}

export function makePuzzle(rng: () => number, level: number): Puzzle {
  const { n, max, top, fill } = bandFor(level);
  for (;;) {
    const cells = shuffle(rng, Array.from({ length: n * n }, (_, i) => i)).slice(0, Math.round(n * n * fill));
    const site = Array.from({ length: n }, (_, y) => Array.from({ length: n }, (_, x) => cells.includes(y * n + x)));
    const h = site.map((row) => row.map((s) => (s ? (top ? 1 : 0) + Math.floor(rng() * rng() * (max + (top ? 0 : 1))) : 0)));
    const front = frontOf(h);
    const side = sideOf(h);
    if (front.includes(0) || side.includes(0)) continue;
    if (Math.max(...front) < max - 1 || new Set([...front, ...side]).size < Math.min(3, n - 1)) continue;
    return { n, max, front, side, site, top, ...fewest(front, side, site, top) };
  }
}

export const starsFor = (blocks: number, par: number) => (blocks <= par ? 3 : blocks <= par + 2 ? 2 : 1);
