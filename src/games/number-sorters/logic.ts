import { pick, shuffle } from '../shared/iq/rules';

/** Number Sorters: put each number in the right hoop. */
export type Rule = { kind: 'odd' } | { kind: 'even' } | { kind: 'over' | 'under' | 'times' | 'ends'; n: number };
export function fits(r: Rule, v: number): boolean {
  switch (r.kind) {
    case 'odd':
      return v % 2 === 1;
    case 'even':
      return v % 2 === 0;
    case 'over':
      return v > r.n;
    case 'under':
      return v < r.n;
    case 'times':
      return v % r.n === 0;
    case 'ends':
      return v % 10 === r.n;
  }
}
export interface Puzzle {
  /** Sort into the hoops, or work out what the hoop's rule is. */
  mode: 'sort' | 'guess';
  rules: Rule[];
  numbers: number[];
  /** Rules to choose from, when guessing. */
  options: Rule[];
}
/** Which hoops a number is in: 0 none, 1 the first, 2 the second, 3 both. */
export const where = (rules: Rule[], v: number) => rules.reduce((sum, r, k) => sum + (fits(r, v) ? 1 << k : 0), 0);

function rulesFor(level: number, top: number): Rule[] {
  const half = top / 2;
  const list: Rule[] = [{ kind: 'odd' }, { kind: 'even' }, { kind: 'over', n: half }, { kind: 'under', n: half }, { kind: 'times', n: 5 }, { kind: 'times', n: 10 }];
  if (level >= 3) list.push({ kind: 'times', n: 2 }, { kind: 'over', n: half / 2 }, { kind: 'under', n: half + 5 });
  if (level >= 8) list.push({ kind: 'times', n: 3 }, { kind: 'times', n: 4 }, { kind: 'ends', n: 1 }, { kind: 'ends', n: 7 });
  if (level >= 18) list.push({ kind: 'times', n: 6 }, { kind: 'times', n: 8 });
  return list;
}
export const same = (a: Rule, b: Rule) => JSON.stringify(a) === JSON.stringify(b);

export function makePuzzle(rng: () => number, level: number, i: number): Puzzle {
  const top = level < 3 ? 20 : level < 10 ? 50 : 100;
  const list = rulesFor(level, top);
  const all = Array.from({ length: top }, (_, k) => k + 1);
  if (level >= 4 && i === 1) {
    for (;;) {
      const right = pick(rng, list);
      const inside = shuffle(rng, all.filter((v) => fits(right, v))).slice(0, 4);
      const outside = shuffle(rng, all.filter((v) => !fits(right, v))).slice(0, 4);
      if (inside.length < 4 && right.kind !== 'ends') continue;
      const wrong = shuffle(rng, list.filter((r) => inside.some((v) => !fits(r, v)) || outside.some((v) => fits(r, v)))).slice(0, 3);
      if (wrong.length === 3) return { mode: 'guess', rules: [right], numbers: [...inside, ...outside], options: shuffle(rng, [right, ...wrong]) };
    }
  }
  const hoops = level < 6 ? 1 : 2;
  const count = hoops === 1 ? 6 : 8;
  for (;;) {
    const rules = shuffle(rng, list).slice(0, hoops);
    const parts = Array.from({ length: 1 << hoops }, (_, w) => all.filter((v) => where(rules, v) === w));
    // Every part gets a number, so the rules must overlap.
    if (parts.some((p) => p.length < 2)) continue;
    const first = parts.map((p) => pick(rng, p));
    const rest = shuffle(rng, parts.flatMap((p) => shuffle(rng, p).slice(0, 3)).filter((v) => !first.includes(v)));
    return { mode: 'sort', rules, numbers: shuffle(rng, [...first, ...rest].slice(0, count)), options: [] };
  }
}
