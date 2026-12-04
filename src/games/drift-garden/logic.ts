/**
 * Drift Garden rules: a one-swipe sliding puzzle.
 *
 * - Seeds sit on a garden grid with rocks and pots. A swipe moves EVERY loose
 *   seed in that direction until it hits a rock, the edge, a planted flower or
 *   another seed.
 * - A seed that slides onto an empty pot of its own colour stops there and is
 *   planted: it becomes a flower, which blocks like a rock. Pots of another
 *   colour don't stop it.
 * - Plant every seed. Par is the fewest swipes possible, found by a solver,
 *   so every garden is guaranteed solvable.
 * - Pure: no DOM, seeded randomness for tests and daily gardens.
 */

export type Dir = 'up' | 'down' | 'left' | 'right';
export const DIRS: Dir[] = ['up', 'down', 'left', 'right'];
const STEP: Record<Dir, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

/** Seed and pot colours. */
export const COLORS = 3;

export interface Garden {
  size: number;
  /** Rock cells (index = r * size + c). */
  rocks: number[];
  /** Pot cell → colour. */
  pots: { cell: number; color: number }[];
  /** Starting seeds. */
  seeds: { cell: number; color: number }[];
  /** Fewest swipes that plant every seed. */
  par: number;
}

export interface Seed {
  id: number;
  cell: number;
  color: number;
  planted: boolean;
}

export interface Board {
  size: number;
  rocks: Set<number>;
  /** Pot cell → colour, for pots not yet filled. */
  pots: Map<number, number>;
  seeds: Seed[];
}

export function boardFor(g: Garden): Board {
  return {
    size: g.size,
    rocks: new Set(g.rocks),
    pots: new Map(g.pots.map((p) => [p.cell, p.color])),
    seeds: g.seeds.map((s, id) => ({ id, cell: s.cell, color: s.color, planted: false })),
  };
}

export const cloneBoard = (b: Board): Board => ({
  size: b.size,
  rocks: b.rocks,
  pots: new Map(b.pots),
  seeds: b.seeds.map((s) => ({ ...s })),
});

export const solved = (b: Board) => b.seeds.every((s) => s.planted);

/** One step of a seed's slide, for the animation. */
export interface Slide {
  id: number;
  from: number;
  to: number;
  planted: boolean;
}

/**
 * Swipe the board in place. Seeds nearest the far edge move first, so the
 * ones behind stop against them. Returns each seed's slide (empty if nothing
 * moved).
 */
export function swipe(b: Board, dir: Dir): Slide[] {
  const [dx, dy] = STEP[dir];
  const n = b.size;
  const loose = b.seeds.filter((s) => !s.planted);
  // Leading seeds first: for "right", the largest column first, and so on.
  const lead = (s: Seed) => (dx ? (s.cell % n) * dx : Math.floor(s.cell / n) * dy);
  loose.sort((a, c) => lead(c) - lead(a));
  const taken = new Set(b.seeds.map((s) => s.cell));
  const slides: Slide[] = [];
  for (const s of loose) {
    taken.delete(s.cell);
    let c = s.cell % n;
    let r = Math.floor(s.cell / n);
    let planted = false;
    for (;;) {
      const nc = c + dx;
      const nr = r + dy;
      if (nc < 0 || nr < 0 || nc >= n || nr >= n) break;
      const next = nr * n + nc;
      if (b.rocks.has(next) || taken.has(next)) break;
      c = nc;
      r = nr;
      if (b.pots.get(next) === s.color) {
        planted = true;
        break;
      }
    }
    const to = r * n + c;
    if (to !== s.cell) slides.push({ id: s.id, from: s.cell, to, planted });
    s.cell = to;
    if (planted) {
      s.planted = true;
      b.pots.delete(to);
    }
    taken.add(to);
  }
  return slides;
}

const key = (b: Board) =>
  b.seeds
    .map((s) => (s.planted ? -1 - s.cell : s.cell))
    .join(',');

/**
 * Fewest swipes to plant every seed (breadth-first search), or -1 if it
 * can't be done within `limit` swipes. Also returns one shortest solution.
 */
export function solve(b: Board, limit = 14, maxStates = 200_000): { par: number; moves: Dir[] } {
  if (solved(b)) return { par: 0, moves: [] };
  const seen = new Set([key(b)]);
  let frontier: { board: Board; moves: Dir[] }[] = [{ board: b, moves: [] }];
  for (let depth = 1; depth <= limit && frontier.length; depth++) {
    const next: typeof frontier = [];
    for (const { board, moves } of frontier) {
      for (const d of DIRS) {
        const nb = cloneBoard(board);
        if (!swipe(nb, d).length) continue;
        const k = key(nb);
        if (seen.has(k)) continue;
        seen.add(k);
        if (solved(nb)) return { par: depth, moves: [...moves, d] };
        next.push({ board: nb, moves: [...moves, d] });
      }
    }
    if (seen.size > maxStates) break;
    frontier = next;
  }
  return { par: -1, moves: [] };
}

export interface GardenSpec {
  size: number;
  seeds: number;
  rocks: [number, number];
  /** Accepted par range: not trivial, not exhausting. */
  par: [number, number];
}

/** The day's three gardens, growing in size. */
export const DAILY_SPECS: GardenSpec[] = [
  { size: 5, seeds: 2, rocks: [3, 5], par: [3, 5] },
  { size: 6, seeds: 3, rocks: [5, 7], par: [4, 7] },
  { size: 7, seeds: 3, rocks: [7, 10], par: [6, 9] },
];

/**
 * Make a garden: scatter rocks, pots and seeds at random and keep the first
 * layout whose shortest solution falls in the spec's par range. The solver
 * proves it can be solved and sets par.
 */
export function generateGarden(spec: GardenSpec, rng: () => number): Garden {
  const n = spec.size;
  let best: Garden | null = null;
  for (let attempt = 0; attempt < 4000; attempt++) {
    const cells = Array.from({ length: n * n }, (_, i) => i);
    for (let k = cells.length - 1; k > 0; k--) {
      const j = Math.floor(rng() * (k + 1));
      [cells[k], cells[j]] = [cells[j]!, cells[k]!];
    }
    const rockCount = spec.rocks[0] + Math.floor(rng() * (spec.rocks[1] - spec.rocks[0] + 1));
    const rocks = cells.splice(0, rockCount);
    // Colours: all different when there are few seeds, so each pot has one owner.
    const colors = Array.from({ length: spec.seeds }, (_, i) => i % COLORS);
    const pots = colors.map((color) => ({ cell: cells.pop()!, color }));
    const seeds = colors.map((color) => ({ cell: cells.pop()!, color }));
    const g: Garden = { size: n, rocks, pots, seeds, par: 0 };
    const { par } = solve(boardFor(g), spec.par[1]);
    if (par < 0) continue;
    g.par = par;
    if (par >= spec.par[0]) return g;
    if (!best || par > best.par) best = g;
  }
  // Unreachable in practice; fall back to the hardest solvable layout found.
  return best!;
}

/** Points for one garden: 100 at par, 15 fewer per extra swipe, at least 25. */
export const gardenPoints = (swipes: number, par: number) => Math.max(25, 100 - 15 * Math.max(0, swipes - par));
