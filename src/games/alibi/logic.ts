import { pick, shuffle } from '../shared/iq/rules';

/**
 * Alibi: each suspect was in a different room, at a different hour, with a different thing.
 * Categories: 0 people, 1 rooms, 2 hours, 3 things. `seat[c][v]` is the person with value v.
 */
export interface Ent {
  c: number;
  v: number;
}
export type Clue =
  | { t: 'is' | 'not'; a: Ent; b: Ent }
  /** a goes with b or with c, two values of one category. */
  | { t: 'or'; a: Ent; b: Ent; c: Ent }
  /** a came some time before b, or the hour just before. */
  | { t: 'before' | 'just'; a: Ent; b: Ent };
/** For each category, each value's person. */
export type Seating = number[][];

export function holds(q: Clue, s: Seating): boolean {
  const who = (e: Ent) => s[e.c]![e.v]!;
  const a = who(q.a);
  const b = who(q.b);
  if (q.t === 'is') return a === b;
  if (q.t === 'not') return a !== b;
  if (q.t === 'or') return a === b || a === who(q.c);
  const gap = s[2]!.indexOf(b) - s[2]!.indexOf(a);
  return q.t === 'before' ? gap > 0 : gap === 1;
}

/** Every order of the first n numbers. */
export function orders(n: number): number[][] {
  if (n === 0) return [[]];
  return orders(n - 1).flatMap((o) => Array.from({ length: n }, (_, i) => [...o.slice(0, i), n - 1, ...o.slice(i)]));
}
/** How many seatings fit all the clues, stopping at `stop`. */
export function count(n: number, cats: number[], clues: Clue[], stop = 2): number {
  const all = orders(n);
  const seat: Seating = [Array.from({ length: n }, (_, i) => i), [], [], []];
  const used = new Set<number>([0]);
  // Each clue is checked as soon as every category it needs has been seated.
  const stages = cats.map((c) => {
    used.add(c);
    const now = new Set(used);
    return now;
  });
  const needs = (q: Clue) => [q.a.c, q.b.c, ...(q.t === 'before' || q.t === 'just' ? [2] : [])];
  const at = cats.map((_, i) => clues.filter((q) => needs(q).every((c) => stages[i]!.has(c)) && (i === 0 || !needs(q).every((c) => stages[i - 1]!.has(c)))));
  let found = 0;
  const go = (i: number) => {
    if (i === cats.length) {
      found++;
      return;
    }
    for (const o of all) {
      seat[cats[i]!] = o;
      if (at[i]!.every((q) => holds(q, seat))) go(i + 1);
      if (found >= stop) return;
    }
  };
  go(0);
  return found;
}

export interface Band {
  n: number;
  /** Categories in play besides people. */
  cats: number[];
  /** Share of plain "is" clues in the pool, low to high. */
  plain: number;
}
export function bandFor(level: number): Band {
  if (level < 3) return { n: 3, cats: [1, 2], plain: 0.5 };
  if (level < 7) return { n: 3, cats: [2, 1, 3], plain: 0.35 };
  if (level < 11) return { n: 4, cats: [2, 1], plain: 0.2 };
  if (level < 18) return { n: 4, cats: [2, 1, 3], plain: 0.25 };
  if (level < 24) return { n: 4, cats: [2, 1, 3], plain: 0.05 };
  return { n: 5, cats: [2, 1, 3], plain: 0.1 };
}

export interface Puzzle {
  n: number;
  cats: number[];
  seat: Seating;
  clues: Clue[];
  /** What is known about the thief. */
  crime: Ent;
  thief: number;
}
function clue(rng: () => number, b: Band, seat: Seating): Clue | null {
  const ent = (c = pick(rng, [0, ...b.cats])): Ent => ({ c, v: Math.floor(rng() * b.n) });
  const a = ent();
  const r = rng();
  let q: Clue;
  if (r < b.plain) {
    const c = pick(rng, [0, ...b.cats].filter((k) => k !== a.c));
    q = { t: 'is', a, b: { c, v: seat[c]!.indexOf(seat[a.c]![a.v]!) } };
  } else {
    const e = ent();
    const kind = rng();
    if (kind < 0.35) q = { t: 'not', a, b: e };
    else if (kind < 0.65) q = { t: 'or', a, b: e, c: ent(e.c) };
    else q = { t: kind < 0.85 ? 'before' : 'just', a, b: e };
  }
  if ((q.t === 'before' || q.t === 'just') && (q.a.c === 2 || q.b.c === 2)) return null;
  if (q.a.c === q.b.c && q.t !== 'before' && q.t !== 'just') return null;
  if (q.t === 'or' && q.b.v === q.c.v) return null;
  // Speak of people first.
  if ((q.t === 'is' || q.t === 'not') && q.b.c === 0) q = { t: q.t, a: q.b, b: q.a };
  return holds(q, seat) ? q : null;
}
export function makePuzzle(rng: () => number, level: number): Puzzle {
  const b = bandFor(level);
  let best: Puzzle | null = null;
  for (let t = 0; t < 12; t++) {
    const order = () => shuffle(rng, Array.from({ length: b.n }, (_, i) => i));
    const seat: Seating = [Array.from({ length: b.n }, (_, i) => i), order(), order(), order()];
    let clues: Clue[] = [];
    while (clues.length < 12 || count(b.n, b.cats, clues) !== 1) {
      const q = clue(rng, b, seat);
      if (q && !clues.some((k) => JSON.stringify(k) === JSON.stringify(q))) clues.push(q);
    }
    for (const q of shuffle(rng, clues)) {
      const rest = clues.filter((k) => k !== q);
      if (count(b.n, b.cats, rest) === 1) clues = rest;
    }
    const c = pick(rng, b.cats);
    const thief = Math.floor(rng() * b.n);
    const p = { n: b.n, cats: [...b.cats].sort(), seat, clues, crime: { c, v: seat[c]!.indexOf(thief) }, thief };
    if (!best || p.clues.length < best.clues.length) best = p;
    if (best.clues.length <= b.n + 2) break;
  }
  return best!;
}

export const starsFor = (wrong: number) => Math.max(0, 3 - wrong);
