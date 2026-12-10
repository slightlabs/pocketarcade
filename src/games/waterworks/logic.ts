/**
 * Waterworks: rotate pipe tiles until water from the pump reaches every tile
 * with no open ends.
 *
 * - A board is a random spanning tree over the grid (every tile joined, no
 *   loops), then each tile is given a random rotation.
 * - Tile shapes are bitmasks: up 1, right 2, down 4, left 8. Rotating
 *   clockwise moves each bit one place round.
 * - Any arrangement where every opening meets a neighbour's opening and the
 *   water reaches all tiles counts as solved, not just the generated one.
 * - Points: the level's base, plus up to the same again for using no more
 *   turns than needed, minus 10% of the base per hint.
 */
import type { Difficulty } from '../shared/difficulty';

export const SIZE: Record<Difficulty, number> = { easy: 5, normal: 7, hard: 9 };
export const BASE: Record<Difficulty, number> = { easy: 100, normal: 250, hard: 400 };

export const UP = 1;
export const RIGHT = 2;
export const DOWN = 4;
export const LEFT = 8;
const DIRS = [
  { bit: UP, dr: -1, dc: 0, opp: DOWN },
  { bit: RIGHT, dr: 0, dc: 1, opp: LEFT },
  { bit: DOWN, dr: 1, dc: 0, opp: UP },
  { bit: LEFT, dr: 0, dc: -1, opp: RIGHT },
] as const;

/** Rotate a shape clockwise `times` quarter turns. */
export function rotate(mask: number, times = 1): number {
  let m = mask;
  for (let k = 0; k < ((times % 4) + 4) % 4; k++) m = ((m << 1) | (m >> 3)) & 15;
  return m;
}

/** Fewest clockwise quarter turns from `from` to `to`, or -1 if impossible. */
export function turnsBetween(from: number, to: number): number {
  for (let k = 0; k < 4; k++) if (rotate(from, k) === to) return k;
  return -1;
}

export interface Board {
  n: number;
  /** Gaps in the board: no pipe, nothing to fill. */
  holes: boolean[];
  /** The generated answer. */
  solution: number[];
  /** Current shapes as scrambled. */
  tiles: number[];
  source: number;
  /** Turns needed to reach the generated answer (a fair target). */
  par: number;
}

/** A random spanning tree from the centre (randomised Prim's). */
export function spanningTree(n: number, rng: () => number, holes: boolean[] = []): number[] {
  const masks = new Array<number>(n * n).fill(0);
  const source = Math.floor(n / 2) * n + Math.floor(n / 2);
  const open = n * n - holes.filter(Boolean).length;
  const inTree = new Set([source]);
  const frontier: [number, number][] = [];
  const addEdges = (i: number) => {
    const r = Math.floor(i / n);
    const c = i % n;
    DIRS.forEach((d, k) => {
      const rr = r + d.dr;
      const cc = c + d.dc;
      if (rr >= 0 && rr < n && cc >= 0 && cc < n && !inTree.has(rr * n + cc) && !holes[rr * n + cc]) frontier.push([i, k]);
    });
  };
  addEdges(source);
  while (inTree.size < open && frontier.length) {
    const pick = Math.floor(rng() * frontier.length);
    const [i, k] = frontier[pick]!;
    frontier[pick] = frontier[frontier.length - 1]!;
    frontier.pop();
    const d = DIRS[k]!;
    const j = (Math.floor(i / n) + d.dr) * n + (i % n) + d.dc;
    if (inTree.has(j)) continue;
    // Avoid four-way crosses: they never need turning and read as clutter.
    if (masks[i]! === 15 - d.bit) continue;
    masks[i]! |= d.bit;
    masks[j]! |= d.opp;
    inTree.add(j);
    addEdges(j);
  }
  return masks;
}

export function generate(level: Difficulty, rng: () => number): Board {
  return generateBoard(SIZE[level], 0, rng);
}

/** Every open cell can reach every other (so holes never cut the board in two). */
function joined(n: number, holes: boolean[]): boolean {
  const start = holes.findIndex((h) => !h);
  const seen = new Set([start]);
  const stack = [start];
  while (stack.length) {
    const i = stack.pop()!;
    for (const d of DIRS) {
      const rr = Math.floor(i / n) + d.dr;
      const cc = (i % n) + d.dc;
      const j = rr * n + cc;
      if (rr >= 0 && rr < n && cc >= 0 && cc < n && !holes[j] && !seen.has(j)) {
        seen.add(j);
        stack.push(j);
      }
    }
  }
  return seen.size === holes.filter((h) => !h).length;
}

/** A board of size n with `gaps` holes (never the pump), scrambled so it needs real work. */
export function generateBoard(n: number, gaps: number, rng: () => number): Board {
  const source = Math.floor(n / 2) * n + Math.floor(n / 2);
  for (;;) {
    const holes = new Array<boolean>(n * n).fill(false);
    for (let k = 0; k < gaps; k++) {
      const i = Math.floor(rng() * n * n);
      if (i !== source) holes[i] = true;
    }
    if (!joined(n, holes)) continue;
    const solution = spanningTree(n, rng, holes);
    const tiles = solution.map((m) => rotate(m, Math.floor(rng() * 4)));
    const par = tiles.reduce((t, m, i) => t + Math.max(0, turnsBetween(m, solution[i]!)), 0);
    const open = holes.filter((h) => !h).length;
    if (par >= open * 0.6 && !solved(n, tiles, source, holes)) return { n, holes, solution, tiles, source, par };
  }
}

/** Tiles reached by water from the source through matching openings. */
export function wet(n: number, tiles: number[], source: number): Set<number> {
  const seen = new Set([source]);
  const stack = [source];
  while (stack.length) {
    const i = stack.pop()!;
    const r = Math.floor(i / n);
    const c = i % n;
    for (const d of DIRS) {
      if (!(tiles[i]! & d.bit)) continue;
      const rr = r + d.dr;
      const cc = c + d.dc;
      if (rr < 0 || rr >= n || cc < 0 || cc >= n) continue;
      const j = rr * n + cc;
      if (tiles[j]! & d.opp && !seen.has(j)) {
        seen.add(j);
        stack.push(j);
      }
    }
  }
  return seen;
}

/** Every opening meets a neighbour's, and water reaches all tiles. */
export function solved(n: number, tiles: number[], source: number, holes: boolean[] = []): boolean {
  for (let i = 0; i < n * n; i++) {
    const r = Math.floor(i / n);
    const c = i % n;
    for (const d of DIRS) {
      if (!(tiles[i]! & d.bit)) continue;
      const rr = r + d.dr;
      const cc = c + d.dc;
      if (rr < 0 || rr >= n || cc < 0 || cc >= n) return false;
      if (!(tiles[rr * n + cc]! & d.opp)) return false;
    }
  }
  return wet(n, tiles, source).size === n * n - holes.filter(Boolean).length;
}

export function points(level: Difficulty, turns: number, par: number, hints: number): number {
  const base = BASE[level];
  const bonus = turns > 0 ? Math.round(base * Math.min(1, par / turns)) : base;
  return Math.max(0, base + bonus - Math.round(base * 0.1 * hints));
}

// ---------------------------------------------------------------- Pipe Packs

export interface PackLevel {
  n: number;
  gaps: number;
  seed: number;
}
/** Three packs of ten: small and plain, then bigger boards with gaps to route round. */
export const PACKS: PackLevel[][] = [0, 1, 2].map((p) =>
  Array.from({ length: 10 }, (_, i) => ({
    n: p === 0 ? (i < 5 ? 4 : 5) : p === 1 ? (i < 5 ? 6 : 7) : i < 5 ? 8 : 9,
    gaps: p === 0 ? 0 : p === 1 ? 2 + Math.floor(i / 3) : 4 + Math.floor(i / 2),
    seed: 7001 + p * 100 + i,
  })),
);
export const LEVEL_COUNT = 30;
export const levelAt = (k: number) => PACKS[Math.floor(k / 10)]![k % 10]!;
/** The daily board: 7×7 with a few gaps. */
export const DAILY: Omit<PackLevel, 'seed'> = { n: 7, gaps: 4 };

/** Stars from turns against par; each hint costs one. */
export function levelStars(turns: number, par: number, hints: number): number {
  const base = turns <= par ? 3 : turns <= Math.ceil(par * 1.5) ? 2 : 1;
  return Math.max(1, base - hints);
}
