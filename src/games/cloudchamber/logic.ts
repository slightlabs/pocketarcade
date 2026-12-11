import { shuffle } from '../shared/iq/rules';

/** Cloudchamber: find crystals in a sealed box from where rays come out. */
export interface Puzzle {
  n: number;
  /** Cells, row by row. */
  crystals: number[];
  rays: number;
}
/** What became of a ray: swallowed, sent straight back, or out at another port. */
export type Fate = 'in' | 'back' | number;

/** Ports run clockwise from the top left: top, right, bottom, left. */
export function portAt(n: number, port: number): { x: number; y: number; dx: number; dy: number } {
  const i = port % n;
  return [
    { x: i, y: -1, dx: 0, dy: 1 },
    { x: n, y: i, dx: -1, dy: 0 },
    { x: n - 1 - i, y: n, dx: 0, dy: -1 },
    { x: -1, y: n - 1 - i, dx: 1, dy: 0 },
  ][Math.floor(port / n)]!;
}
const portOf = (n: number, x: number, y: number) => (y < 0 ? x : x >= n ? n + y : y >= n ? 2 * n + (n - 1 - x) : 3 * n + (n - 1 - y));

/** Send a ray in, and say what becomes of it. `trail` gathers the cells it passes. */
export function fire(n: number, crystals: number[], port: number, trail?: [number, number][]): Fate {
  const at = (x: number, y: number) => x >= 0 && y >= 0 && x < n && y < n && crystals.includes(y * n + x);
  let { x, y, dx, dy } = portAt(n, port);
  for (let step = 0; step < 400; step++) {
    const ax = x + dx;
    const ay = y + dy;
    if (at(ax, ay)) return 'in';
    const left = at(ax + dy, ay - dx);
    const right = at(ax - dy, ay + dx);
    const outside = x < 0 || y < 0 || x >= n || y >= n;
    if (outside && (left || right)) return 'back';
    if (left && right) [dx, dy] = [-dx, -dy];
    else if (left) [dx, dy] = [-dy, dx];
    else if (right) [dx, dy] = [dy, -dx];
    else {
      x = ax;
      y = ay;
      if (x < 0 || y < 0 || x >= n || y >= n) {
        const out = portOf(n, x, y);
        return out === port ? 'back' : out;
      }
      trail?.push([x, y]);
    }
  }
  return 'back';
}
export const fates = (n: number, crystals: number[]) => Array.from({ length: 4 * n }, (_, p) => fire(n, crystals, p));
/** Could rays tell these two layouts apart? */
export const alike = (n: number, a: number[], b: number[]) => fates(n, a).join() === fates(n, b).join();

export interface Band {
  n: number;
  crystals: number;
  rays: number;
}
export function bandFor(level: number): Band {
  const n = level < 9 ? 5 : level < 19 ? 6 : 7;
  const crystals = level < 4 ? 2 : level < 13 ? 3 : level < 24 ? 4 : 5;
  return { n, crystals, rays: Math.max(8, Math.round(4 * n * Math.max(0.5, 0.65 - level * 0.005))) };
}
export function makePuzzle(rng: () => number, level: number): Puzzle {
  const b = bandFor(level);
  return { n: b.n, crystals: shuffle(rng, Array.from({ length: b.n * b.n }, (_, i) => i)).slice(0, b.crystals).sort((x, y) => x - y), rays: b.rays };
}

export const starsFor = (wrong: number) => Math.max(0, 3 - wrong);
