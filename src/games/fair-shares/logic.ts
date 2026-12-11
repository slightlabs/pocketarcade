import { pick } from '../shared/iq/rules';

/** Fair Shares: share treats out equally, with any left over for the dog. */
export interface Puzzle {
  /** Share among so many friends, or put so many in each bag. */
  mode: 'share' | 'bags';
  treats: number;
  /** Friends, or how many to a bag. */
  by: number;
  /** Deal them out bit by bit, rather than working it out first. */
  deal: boolean;
}
export const each = (p: Puzzle) => Math.floor(p.treats / p.by);
export const rest = (p: Puzzle) => p.treats % p.by;

export function makePuzzle(rng: () => number, level: number, i: number): Puzzle {
  const between = (a: number, b: number) => a + Math.floor(rng() * (b - a + 1));
  const by = level < 4 ? pick(rng, [2, 3, 4]) : level < 10 ? pick(rng, [2, 3, 4, 5]) : level < 20 ? pick(rng, [3, 4, 5, 6]) : pick(rng, [3, 4, 5, 6, 7, 8]);
  const times = level < 4 ? between(2, 5) : level < 10 ? between(3, 8) : between(3, Math.min(10, Math.floor(60 / by)));
  // Some left over, from the middle levels on.
  const left = level < 6 ? 0 : level < 10 || i % 2 ? between(0, by - 1) : between(1, by - 1);
  return { mode: level >= 14 && i % 2 ? 'bags' : 'share', treats: by * times + left, by, deal: level < 8 };
}
