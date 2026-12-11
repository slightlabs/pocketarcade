/**
 * Gridlock: slide cars along their lanes to let the red van out on the right.
 * A yard is six by six, written row by row: a letter per vehicle, A for the van.
 */
export const N = 6;
export const EXIT_ROW = 2;

export interface Car {
  /** True if it moves left and right. */
  across: boolean;
  /** Its fixed row (or column). */
  lane: number;
  len: number;
}
export interface Yard {
  cars: Car[];
  /** Where each car starts along its lane. The van is car 0. */
  pos: number[];
}

export function parse(s: string): Yard {
  const cars: Car[] = [];
  const pos: number[] = [];
  for (const ch of [...new Set(s.replace(/\./g, ''))].sort()) {
    const a = s.indexOf(ch);
    const len = s.split(ch).length - 1;
    const across = s[a + 1] === ch && a % N < N - 1;
    cars.push({ across, lane: across ? Math.floor(a / N) : a % N, len });
    pos.push(across ? a % N : Math.floor(a / N));
  }
  return { cars, pos };
}

const cellOf = (c: Car, at: number) => (c.across ? c.lane * N + at : at * N + c.lane);
export function occupied(cars: Car[], pos: number[]): Int8Array {
  const g = new Int8Array(N * N).fill(-1);
  for (let i = 0; i < cars.length; i++) for (let k = 0; k < cars[i]!.len; k++) g[cellOf(cars[i]!, pos[i]! + k)] = i;
  return g;
}
/** How far a car can slide: lowest and highest position. */
export function range(cars: Car[], pos: number[], i: number, g = occupied(cars, pos)): [number, number] {
  const c = cars[i]!;
  let lo = pos[i]!;
  let hi = lo;
  while (lo > 0 && g[cellOf(c, lo - 1)]! < 0) lo--;
  while (hi + c.len < N && g[cellOf(c, hi + c.len)]! < 0) hi++;
  return [lo, hi];
}
export const solved = (y: Pick<Yard, 'cars'>, pos: number[]) => pos[0] === N - y.cars[0]!.len;

/** Fewest slides to get the van out, as [car, position] steps; null if it can't be done. */
export function solve(cars: Car[], start: number[]): [number, number][] | null {
  const from = new Map<string, { prev: string; step: [number, number] } | null>();
  const key = (p: number[]) => p.join('');
  const queue = [start];
  from.set(key(start), null);
  for (let q = 0; q < queue.length; q++) {
    const p = queue[q]!;
    if (solved({ cars }, p)) {
      const out: [number, number][] = [];
      for (let at = from.get(key(p)); at; at = from.get(at.prev)) out.unshift(at.step);
      return out;
    }
    const g = occupied(cars, p);
    for (let i = 0; i < cars.length; i++) {
      const [lo, hi] = range(cars, p, i, g);
      for (let v = lo; v <= hi; v++) {
        if (v === p[i]) continue;
        const next = p.slice();
        next[i] = v;
        const k = key(next);
        if (from.has(k)) continue;
        from.set(k, { prev: key(p), step: [i, v] });
        queue.push(next);
      }
    }
  }
  return null;
}

export const starsFor = (moves: number, par: number) => (moves <= par ? 3 : moves <= Math.ceil(par * 1.3) + 1 ? 2 : 1);
