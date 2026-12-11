import { shuffle } from '../shared/iq/rules';

/** Mirror Garden: plant the other half so that it matches across the mirror. */
export type Mirror = 'up' | 'across' | 'both' | 'slant';
export interface Puzzle {
  n: number;
  mirror: Mirror;
  /** Each square's flower, or -1. */
  whole: number[];
  /** Squares planted for you. */
  given: boolean[];
  kinds: number;
}
/** A square's reflections, itself among them. */
export function twins(n: number, mirror: Mirror, c: number): number[] {
  const x = c % n;
  const y = Math.floor(c / n);
  const at = (a: number, b: number) => b * n + a;
  const f = n - 1;
  const all = mirror === 'up' ? [at(f - x, y)] : mirror === 'across' ? [at(x, f - y)] : mirror === 'slant' ? [at(y, x)] : [at(f - x, y), at(x, f - y), at(f - x, f - y)];
  return [...new Set([c, ...all])];
}
/** Is this square on the side that is planted already? */
export function source(n: number, mirror: Mirror, c: number): boolean {
  const x = c % n;
  const y = Math.floor(c / n);
  if (mirror === 'up') return x < n / 2;
  if (mirror === 'across') return y < n / 2;
  if (mirror === 'slant') return x <= y;
  return x < n / 2 && y < n / 2;
}

export function makePuzzle(rng: () => number, level: number, i: number): Puzzle {
  const mirror: Mirror = level < 6 ? 'up' : level < 10 ? (i % 2 ? 'up' : 'across') : level < 17 ? 'both' : level < 23 ? 'slant' : (['both', 'slant', 'across'] as const)[(level + i) % 3]!;
  const n = level < 3 ? 4 : mirror === 'slant' && level < 20 ? 5 : mirror !== 'slant' && level > 26 ? 8 : 6;
  const kinds = Math.min(3, 1 + Math.floor((level % 10) / 3));
  const cells = Array.from({ length: n * n }, (_, c) => c);
  const whole = cells.map(() => -1);
  const mine = cells.filter((c) => source(n, mirror, c) && !(mirror === 'slant' && twins(n, mirror, c).length === 1));
  const flowers = Math.max(3, Math.round(mine.length * (0.35 + Math.min(0.15, level * 0.005))));
  shuffle(rng, mine).slice(0, flowers).forEach((c, k) => {
    for (const t of twins(n, mirror, c)) whole[t] = k % kinds;
  });
  return { n, mirror, whole, given: cells.map((c) => source(n, mirror, c)), kinds };
}
export const missing = (p: Puzzle) => p.whole.flatMap((v, c) => (v >= 0 && !p.given[c] ? [c] : []));
