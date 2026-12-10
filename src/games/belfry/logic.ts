/**
 * Belfry: change ringing as a puzzle.
 *
 * - A row is an order of bells, 1 (the treble) to n (the tenor). Rounds is 1 2 3 … n.
 * - A change swaps any set of neighbouring pairs, as long as no bell moves twice:
 *   every bell moves at most one place per row, as real bells do.
 * - Ring from rounds to a named row in as few changes as you can. A breadth-first
 *   search over every row gives the exact par.
 * - Later rules: the treble may never move ('fixed'), or the hunt bell must move
 *   every change ('hunt').
 */

export type Rule = 'free' | 'fixed' | 'hunt';
export interface Peal {
  bells: number;
  name: string;
  target: number[];
  rule: Rule;
  par: number;
}

export const rounds = (n: number) => Array.from({ length: n }, (_, i) => i + 1);
export const same = (a: number[], b: number[]) => a.length === b.length && a.every((x, i) => x === b[i]);

/** Swaps are given as the left index of each pair; returns null if two pairs overlap. */
export function applyChange(row: number[], pairs: number[]): number[] | null {
  const out = [...row];
  const used = new Set<number>();
  for (const i of pairs) {
    if (i < 0 || i >= row.length - 1 || used.has(i) || used.has(i + 1)) return null;
    used.add(i);
    used.add(i + 1);
    [out[i], out[i + 1]] = [out[i + 1]!, out[i]!];
  }
  return out;
}

/** Does a change keep to the rule? */
export function allowed(row: number[], pairs: number[], rule: Rule): boolean {
  if (!pairs.length) return false;
  if (rule === 'free') return true;
  const at = row.indexOf(1);
  const moves = pairs.some((i) => i === at || i + 1 === at);
  return rule === 'fixed' ? !moves : moves;
}

/** Every legal change on n bells: sets of non-overlapping pair positions. */
export function changesFor(n: number): number[][] {
  const out: number[][] = [];
  const walk = (i: number, acc: number[]) => {
    if (i >= n - 1) {
      if (acc.length) out.push(acc);
      return;
    }
    walk(i + 1, acc);
    walk(i + 2, [...acc, i]);
  };
  walk(0, []);
  return out;
}

/** Fewest changes from rounds to the target under a rule (-1 if it can't be reached). */
export function fewest(n: number, target: number[], rule: Rule): number {
  const key = (r: number[]) => r.join('');
  const goal = key(target);
  const start = rounds(n);
  if (key(start) === goal) return 0;
  const changes = changesFor(n);
  const seen = new Set([key(start)]);
  let frontier = [start];
  for (let depth = 1; frontier.length; depth++) {
    const next: number[][] = [];
    for (const row of frontier) {
      for (const ch of changes) {
        if (!allowed(row, ch, rule)) continue;
        const r = applyChange(row, ch)!;
        const k = key(r);
        if (k === goal) return depth;
        if (!seen.has(k)) {
          seen.add(k);
          next.push(r);
        }
      }
    }
    frontier = next;
  }
  return -1;
}

/** Named rows from the ringing tradition. */
export const NAMED: Record<string, (n: number) => number[]> = {
  backrounds: (n) => rounds(n).reverse(),
  queens: (n) => [...rounds(n).filter((b) => b % 2), ...rounds(n).filter((b) => b % 2 === 0)],
  kings: (n) => [...rounds(n).filter((b) => b % 2).reverse(), ...rounds(n).filter((b) => b % 2 === 0)],
  tittums: (n) => {
    const h = Math.ceil(n / 2);
    return rounds(n).map((_, i) => (i % 2 ? h + (i + 1) / 2 : 1 + i / 2));
  },
  whittingtons: (n) => {
    const r = rounds(n);
    const k = r.slice(0, Math.max(0, n - 6));
    const rest = r.slice(k.length);
    return [...k, ...[rest[0], rest[2], rest[4], rest[1], rest[3], rest[5]].filter((x): x is number => x !== undefined)];
  },
  priory: (n) => [...rounds(n).slice(0, n - 2), n, n - 1],
};

const LIST: [number, string, Rule][] = [
  [4, 'priory', 'free'],
  [5, 'queens', 'free'],
  [5, 'tittums', 'free'],
  [6, 'queens', 'free'],
  [6, 'whittingtons', 'free'],
  [6, 'kings', 'free'],
  [5, 'backrounds', 'free'],
  [6, 'backrounds', 'free'],
  [6, 'queens', 'fixed'],
  [6, 'tittums', 'fixed'],
  [7, 'whittingtons', 'fixed'],
  [8, 'queens', 'fixed'],
  [5, 'backrounds', 'fixed'],
  [6, 'backrounds', 'fixed'],
  [7, 'kings', 'fixed'],
  [7, 'backrounds', 'fixed'],
  [5, 'queens', 'hunt'],
  [5, 'kings', 'hunt'],
  [6, 'tittums', 'hunt'],
  [7, 'queens', 'hunt'],
  [8, 'tittums', 'hunt'],
  [4, 'backrounds', 'hunt'],
  [6, 'backrounds', 'hunt'],
  [8, 'backrounds', 'hunt'],
];
export const PEAL_COUNT = LIST.length;
export const CHAPTER_SIZE = 8;

/** A target row that keeps the treble at lead for the fixed rule. */
const fit = (row: number[], rule: Rule) => (rule === 'fixed' && row[0] !== 1 ? [1, ...row.filter((b) => b !== 1)] : row);

/** Par for each peal, from fewest() (checked in the tests; too slow to search on a phone each time). */
export const PARS = [1, 2, 2, 2, 2, 4, 5, 6, 2, 2, 2, 3, 4, 5, 5, 6, 6, 6, 6, 8, 8, 9, 11, 13];

export function pealAt(k: number): Peal {
  const [bells, name, rule] = LIST[k]!;
  const target = fit(NAMED[name]!(bells), rule);
  return { bells, name, target, rule, par: PARS[k] ?? fewest(bells, target, rule) };
}

export const starsFor = (used: number, par: number) => (used <= par ? 3 : used <= par + 2 ? 2 : 1);

/**
 * Changes from the target outwards: rows mapped to how many changes they are from it.
 * Changes undo themselves and the rules look the same either way, so this also says how far
 * any row is from the target, and a tip can step to a row one closer.
 */
export function distances(n: number, target: number[], rule: Rule): Map<string, number> {
  const changes = changesFor(n);
  const dist = new Map([[target.join(''), 0]]);
  let frontier = [target];
  for (let depth = 1; frontier.length; depth++) {
    const next: number[][] = [];
    for (const row of frontier) {
      for (const ch of changes) {
        if (!allowed(row, ch, rule)) continue;
        const r = applyChange(row, ch)!;
        const k = r.join('');
        if (!dist.has(k)) {
          dist.set(k, depth);
          next.push(r);
        }
      }
    }
    frontier = next;
  }
  return dist;
}
/** A change that brings the row one step nearer the target, or null. */
export function tipFrom(row: number[], rule: Rule, dist: Map<string, number>): number[] | null {
  const here = dist.get(row.join(''));
  if (here === undefined || here === 0) return null;
  for (const ch of changesFor(row.length)) {
    if (!allowed(row, ch, rule)) continue;
    if (dist.get(applyChange(row, ch)!.join('')) === here - 1) return ch;
  }
  return null;
}
