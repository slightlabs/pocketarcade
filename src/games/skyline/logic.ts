import { randomLatin, solveLatin } from '../shared/iq/latin';
import { shuffle } from '../shared/iq/rules';

/**
 * Skyline: each row and column holds towers of every height from 1 to n. A clue at the end of a
 * line says how many towers can be seen from there; a tower hides every shorter one behind it.
 */
export interface Puzzle {
  n: number;
  /** 4n clues: top, right, bottom, left, each read left to right or top to bottom. 0 = no clue. */
  clues: number[];
  given: number[];
  answer: number[];
}

/** How many towers show, looking along a line. */
export function seen(line: number[]): number {
  let top = 0;
  let count = 0;
  for (const v of line) {
    if (v > top) {
      top = v;
      count++;
    }
  }
  return count;
}
/** The cells a clue looks along, nearest first. */
export function sight(n: number, k: number): number[] {
  const side = Math.floor(k / n);
  const at = k % n;
  const steps = Array.from({ length: n }, (_, i) => i);
  if (side === 0) return steps.map((i) => i * n + at);
  if (side === 1) return steps.map((i) => at * n + n - 1 - i);
  if (side === 2) return steps.map((i) => (n - 1 - i) * n + at);
  return steps.map((i) => at * n + i);
}
/** Could this line, with gaps as 0, still match its clue? */
export function possible(line: number[], clue: number, n: number): boolean {
  if (!clue) return true;
  let top = 0;
  let count = 0;
  for (let i = 0; i < n; i++) {
    const v = line[i]!;
    // Past a gap, all we know is that each step can add at most one.
    if (!v) return count <= clue && (top === n ? count === clue : count + Math.min(n - i, n - top) >= clue);
    if (v > top) {
      top = v;
      count++;
    }
    if (count > clue) return false;
    if (top === n) return count === clue;
  }
  return count === clue;
}
export function solve(p: Pick<Puzzle, 'n' | 'clues' | 'given'>, budget?: number): number[][] | null {
  const { n } = p;
  const lines = p.clues.map((_, k) => sight(n, k));
  return solveLatin(
    n,
    p.given,
    (g, i) => {
      const c = i % n;
      const r = Math.floor(i / n);
      return [c, n + r, 2 * n + c, 3 * n + r].every((k) => !p.clues[k] || possible(lines[k]!.map((q) => g[q]!), p.clues[k]!, n));
    },
    budget,
  );
}

export interface Band {
  n: number;
  /** Clues to leave, at best. */
  clues: number;
  given: number;
}
export function bandFor(level: number): Band {
  if (level < 4) return { n: 4, clues: 16, given: 4 - level };
  if (level < 10) return { n: 4, clues: 14 - (level - 4), given: 0 };
  if (level < 16) return { n: 5, clues: 18 - (level - 10), given: 2 };
  if (level < 21) return { n: 5, clues: 12, given: 1 };
  if (level < 26) return { n: 6, clues: 19, given: 5 };
  return { n: 6, clues: 17, given: 3 };
}

export function makePuzzle(rng: () => number, level: number): Puzzle {
  const b = bandFor(level);
  const { n } = b;
  for (;;) {
    const answer = randomLatin(rng, n);
    const clues = Array.from({ length: 4 * n }, (_, k) => seen(sight(n, k).map((i) => answer[i]!)));
    const given = answer.map(() => 0);
    const cells = shuffle(rng, answer.map((_, i) => i));
    for (const i of cells.slice(0, b.given)) given[i] = answer[i]!;
    const p = { n, clues, given, answer };
    const one = (budget: number) => solve(p, budget)?.length === 1;
    // Clues alone may not pin it down: reveal towers until they do.
    let at = b.given;
    while (!one(6000) && at < b.given + 4) {
      given[cells[at]!] = answer[cells[at]!]!;
      at++;
    }
    if (!one(6000)) continue;
    let left = 4 * n;
    for (const k of shuffle(rng, clues.map((_, q) => q))) {
      if (left <= b.clues) break;
      const was = clues[k]!;
      clues[k] = 0;
      if (one(2500)) left--;
      else clues[k] = was;
    }
    return p;
  }
}
