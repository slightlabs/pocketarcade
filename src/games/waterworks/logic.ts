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
  /** The generated answer. */
  solution: number[];
  /** Current shapes as scrambled. */
  tiles: number[];
  source: number;
  /** Turns needed to reach the generated answer (a fair target). */
  par: number;
}

/** A random spanning tree from the centre (randomised Prim's). */
export function spanningTree(n: number, rng: () => number): number[] {
  const masks = new Array<number>(n * n).fill(0);
  const source = Math.floor(n / 2) * n + Math.floor(n / 2);
  const inTree = new Set([source]);
  const frontier: [number, number][] = [];
  const addEdges = (i: number) => {
    const r = Math.floor(i / n);
    const c = i % n;
    DIRS.forEach((d, k) => {
      const rr = r + d.dr;
      const cc = c + d.dc;
      if (rr >= 0 && rr < n && cc >= 0 && cc < n && !inTree.has(rr * n + cc)) frontier.push([i, k]);
    });
  };
  addEdges(source);
  while (inTree.size < n * n) {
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
  const n = SIZE[level];
  for (;;) {
    const solution = spanningTree(n, rng);
    const tiles = solution.map((m) => rotate(m, Math.floor(rng() * 4)));
    const par = tiles.reduce((t, m, i) => t + turnsBetween(m, solution[i]!), 0);
    const source = Math.floor(n / 2) * n + Math.floor(n / 2);
    if (par >= n * n * 0.6 && !solved(n, tiles, source)) return { n, solution, tiles, source, par };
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
export function solved(n: number, tiles: number[], source: number): boolean {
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
  return wet(n, tiles, source).size === n * n;
}

export function points(level: Difficulty, turns: number, par: number, hints: number): number {
  const base = BASE[level];
  const bonus = turns > 0 ? Math.round(base * Math.min(1, par / turns)) : base;
  return Math.max(0, base + bonus - Math.round(base * 0.1 * hints));
}
