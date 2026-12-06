/**
 * Bridges (a public-domain logic puzzle, also known as Hashiwokakero).
 *
 * - Islands sit on a grid, each with a number. Join them with horizontal or
 *   vertical bridges: at most two between a pair, none crossing, and each
 *   island ends with as many bridges as its number. All islands must link
 *   into one group.
 * - Puzzles grow a random connected network, then keep it only if a solver
 *   finds exactly one answer.
 * - Points: 100 / 250 / 400 by level, plus up to the same again for speed,
 *   minus 10% of the base per hint.
 */
import type { Difficulty } from '../shared/difficulty';

export const SIZE: Record<Difficulty, number> = { easy: 7, normal: 9, hard: 11 };
const ISLANDS: Record<Difficulty, [number, number]> = { easy: [8, 11], normal: [14, 18], hard: [20, 26] };
export const BASE: Record<Difficulty, number> = { easy: 100, normal: 250, hard: 400 };
export const PAR: Record<Difficulty, number> = { easy: 90, normal: 240, hard: 480 };

export interface Island {
  r: number;
  c: number;
  need: number;
}

/** A possible bridge between two islands that can see each other. */
export interface Edge {
  a: number;
  b: number;
  horizontal: boolean;
}

export interface Puzzle {
  n: number;
  islands: Island[];
  edges: Edge[];
  /** Pairs of edge indices that would cross. */
  crossings: [number, number][];
  /** Bridges per edge in the answer (0–2). */
  solution: number[];
}

/** Neighbouring island pairs (nearest island to the right and below each one). */
export function edgesFor(n: number, islands: { r: number; c: number }[]): Edge[] {
  const at = new Map(islands.map((s, i) => [s.r * n + s.c, i]));
  const out: Edge[] = [];
  islands.forEach((s, i) => {
    for (let c = s.c + 1; c < n; c++) {
      const j = at.get(s.r * n + c);
      if (j !== undefined) {
        out.push({ a: i, b: j, horizontal: true });
        break;
      }
    }
    for (let r = s.r + 1; r < n; r++) {
      const j = at.get(r * n + s.c);
      if (j !== undefined) {
        out.push({ a: i, b: j, horizontal: false });
        break;
      }
    }
  });
  return out;
}

export function crossingsFor(islands: Island[] | { r: number; c: number }[], edges: Edge[]): [number, number][] {
  const out: [number, number][] = [];
  edges.forEach((h, i) => {
    if (!h.horizontal) return;
    const r = islands[h.a]!.r;
    const c1 = islands[h.a]!.c;
    const c2 = islands[h.b]!.c;
    edges.forEach((v, j) => {
      if (v.horizontal) return;
      const c = islands[v.a]!.c;
      const r1 = islands[v.a]!.r;
      const r2 = islands[v.b]!.r;
      if (c > c1 && c < c2 && r > r1 && r < r2) out.push([i, j]);
    });
  });
  return out;
}

/** Are all islands joined, using edges with at least one bridge? */
export function connected(count: number, edges: Edge[], bridges: number[]): boolean {
  if (!count) return true;
  const adj: number[][] = Array.from({ length: count }, () => []);
  edges.forEach((e, k) => {
    if (bridges[k]) {
      adj[e.a]!.push(e.b);
      adj[e.b]!.push(e.a);
    }
  });
  const seen = new Set([0]);
  const stack = [0];
  while (stack.length)
    for (const j of adj[stack.pop()!]!)
      if (!seen.has(j)) {
        seen.add(j);
        stack.push(j);
      }
  return seen.size === count;
}

/** Find up to `limit` answers; `complete` is false if the search gave up. */
export function solve(p: Pick<Puzzle, 'islands' | 'edges' | 'crossings'>, limit = 2, budget = 60000): { solutions: number[][]; complete: boolean } {
  const { islands, edges, crossings } = p;
  const m = edges.length;
  const of: number[][] = islands.map(() => []);
  edges.forEach((e, k) => {
    of[e.a]!.push(k);
    of[e.b]!.push(k);
  });
  const crossOf: number[][] = edges.map(() => []);
  for (const [x, y] of crossings) {
    crossOf[x]!.push(y);
    crossOf[y]!.push(x);
  }
  // Decide edges island by island, so sums are checked early.
  const order: number[] = [];
  const placed = new Set<number>();
  for (let i = 0; i < islands.length; i++)
    for (const k of of[i]!)
      if (!placed.has(k)) {
        placed.add(k);
        order.push(k);
      }
  const val = new Array<number>(m).fill(-1);
  const solutions: number[][] = [];
  let steps = 0;
  const feasible = (i: number) => {
    let sum = 0;
    let room = 0;
    for (const k of of[i]!) {
      if (val[k]! >= 0) sum += val[k]!;
      else if (!crossOf[k]!.some((x) => val[x]! > 0)) room += 2;
    }
    const need = islands[i]!.need;
    return sum <= need && sum + room >= need;
  };
  const go = (d: number) => {
    if (solutions.length >= limit || ++steps > budget) return;
    if (d === m) {
      if (connected(islands.length, edges, val)) solutions.push([...val]);
      return;
    }
    const k = order[d]!;
    const e = edges[k]!;
    const blocked = crossOf[k]!.some((x) => val[x]! > 0);
    for (const v of blocked ? [0] : [0, 1, 2]) {
      val[k] = v;
      // This edge's islands, and islands on edges it now blocks, must stay possible.
      let ok = feasible(e.a) && feasible(e.b);
      if (ok && v) for (const x of crossOf[k]!) if (!(feasible(edges[x]!.a) && feasible(edges[x]!.b))) ok = false;
      if (ok) go(d + 1);
      if (solutions.length >= limit) break;
    }
    val[k] = -1;
  };
  go(0);
  return { solutions, complete: steps <= budget };
}

/** Grow a random network of islands and bridges. */
function grow(n: number, target: number, rng: () => number): { islands: Island[]; bridgesAt: Map<string, number> } | null {
  const pos: { r: number; c: number }[] = [{ r: Math.floor(rng() * n), c: Math.floor(rng() * n) }];
  const taken = new Set([pos[0]!.r * n + pos[0]!.c]);
  /** Cells covered by bridges (no islands may be placed there, and no crossings). */
  const used = new Map<number, 'h' | 'v'>();
  const links: [number, number, number][] = [];
  const dirs = [
    [0, 1],
    [0, -1],
    [1, 0],
    [-1, 0],
  ] as const;
  for (let tries = 0; tries < 2000 && pos.length < target; tries++) {
    const from = Math.floor(rng() * pos.length);
    const [dr, dc] = dirs[Math.floor(rng() * 4)]!;
    const len = 2 + Math.floor(rng() * Math.max(1, n / 2 - 1));
    const s = pos[from]!;
    const r = s.r + dr * len;
    const c = s.c + dc * len;
    if (r < 0 || r >= n || c < 0 || c >= n || taken.has(r * n + c)) continue;
    // Not next to another island (keeps the picture readable).
    let crowded = false;
    for (const [a, b] of dirs) if (taken.has((r + a) * n + (c + b)) && r + a >= 0 && r + a < n && c + b >= 0 && c + b < n && !(r + a === s.r && c + b === s.c)) crowded = true;
    if (crowded) continue;
    // The path between must be clear of islands and bridges.
    let clear = true;
    for (let k = 1; k < len && clear; k++) {
      const cell = (s.r + dr * k) * n + (s.c + dc * k);
      if (taken.has(cell) || used.has(cell)) clear = false;
    }
    if (!clear || used.has(r * n + c)) continue;
    for (let k = 1; k < len; k++) used.set((s.r + dr * k) * n + (s.c + dc * k), dr ? 'v' : 'h');
    pos.push({ r, c });
    taken.add(r * n + c);
    links.push([from, pos.length - 1, rng() < 0.45 ? 2 : 1]);
  }
  if (pos.length < target) return null;
  const bridgesAt = new Map<string, number>();
  for (const [a, b, k] of links) bridgesAt.set(`${Math.min(a, b)}-${Math.max(a, b)}`, k);
  // A few extra bridges between islands that already see each other, if the way is clear.
  const islands = pos.map((p) => ({ ...p, need: 0 }));
  const edges = edgesFor(n, islands);
  for (const e of edges) {
    const key = `${Math.min(e.a, e.b)}-${Math.max(e.a, e.b)}`;
    if (bridgesAt.has(key) || rng() > 0.35) continue;
    const A = pos[e.a]!;
    const B = pos[e.b]!;
    let clear = true;
    const cells: number[] = [];
    if (e.horizontal) for (let c = A.c + 1; c < B.c; c++) cells.push(A.r * n + c);
    else for (let r = A.r + 1; r < B.r; r++) cells.push(r * n + A.c);
    for (const cell of cells) if (used.has(cell)) clear = false;
    if (!clear) continue;
    for (const cell of cells) used.set(cell, e.horizontal ? 'h' : 'v');
    bridgesAt.set(key, 1 + (rng() < 0.3 ? 1 : 0));
  }
  return { islands, bridgesAt };
}

export function generate(level: Difficulty, rng: () => number): Puzzle {
  const n = SIZE[level];
  const [lo, hi] = ISLANDS[level];
  for (;;) {
    const target = lo + Math.floor(rng() * (hi - lo + 1));
    const g = grow(n, target, rng);
    if (!g) continue;
    const edges = edgesFor(n, g.islands);
    const solution = edges.map((e) => g.bridgesAt.get(`${Math.min(e.a, e.b)}-${Math.max(e.a, e.b)}`) ?? 0);
    // Every grown bridge must be one of the visible edges.
    if (solution.reduce((s, v) => s + v, 0) !== [...g.bridgesAt.values()].reduce((s, v) => s + v, 0)) continue;
    const islands = g.islands.map((s, i) => ({ ...s, need: edges.reduce((t, e, k) => t + (e.a === i || e.b === i ? solution[k]! : 0), 0) }));
    const crossings = crossingsFor(islands, edges);
    const res = solve({ islands, edges, crossings });
    if (res.complete && res.solutions.length === 1) return { n, islands, edges, crossings, solution };
  }
}

/** Bridges at each island for a player's edges. */
export const counts = (p: Puzzle, bridges: number[]) => p.islands.map((_, i) => p.edges.reduce((t, e, k) => t + (e.a === i || e.b === i ? bridges[k]! : 0), 0));

export function solvedBy(p: Puzzle, bridges: number[]): boolean {
  const c = counts(p, bridges);
  return p.islands.every((s, i) => c[i] === s.need) && connected(p.islands.length, p.edges, bridges) && !p.crossings.some(([x, y]) => bridges[x]! > 0 && bridges[y]! > 0);
}

export function points(level: Difficulty, seconds: number, hints: number): number {
  const base = BASE[level];
  const speed = Math.round(base * Math.max(0, 1 - seconds / (PAR[level] * 2)));
  return Math.max(0, base + speed - Math.round(base * 0.1 * hints));
}
