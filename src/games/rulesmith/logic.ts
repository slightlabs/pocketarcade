import { pick, shuffle } from '../shared/iq/rules';

/**
 * Rulesmith: find a secret rule by experiment, then prove it by sorting new figures.
 * A figure is a row of tokens; a token has a shape, a fill and one to four dots.
 */
export interface Token {
  shape: number;
  fill: number;
  dots: number;
}
export type Figure = Token[];
export type Attr = keyof Token;
export const SIZES: Record<Attr, number> = { shape: 4, fill: 3, dots: 4 };
export const ATTRS: Attr[] = ['shape', 'fill', 'dots'];

/** A rule as data, so it can be tested and worded in any language. */
export type Rule =
  | { k: 'is'; a: Attr; v: number }
  | { k: 'not'; a: Attr; v: number }
  | { k: 'min'; v: number }
  | { k: 'max'; v: number }
  | { k: 'even' }
  | { k: 'odd' }
  | { k: 'and' | 'or' | 'xor'; l: Rule; r: Rule }
  // Rules about a whole row.
  | { k: 'any' | 'none' | 'one'; a: Attr; v: number }
  | { k: 'same' | 'differ' | 'ends' | 'neighbours'; a: Attr }
  | { k: 'sumEven' | 'sumOdd' | 'rising' | 'falling' | 'midMost' }
  | { k: 'sumMin' | 'sumMax'; v: number };

export function obeys(f: Figure, r: Rule): boolean {
  const t = f[0]!;
  const sum = () => f.reduce((n, q) => n + q.dots, 0);
  switch (r.k) {
    case 'is': return t[r.a] === r.v;
    case 'not': return t[r.a] !== r.v;
    case 'min': return t.dots >= r.v;
    case 'max': return t.dots <= r.v;
    case 'even': return t.dots % 2 === 0;
    case 'odd': return t.dots % 2 === 1;
    case 'and': return obeys(f, r.l) && obeys(f, r.r);
    case 'or': return obeys(f, r.l) || obeys(f, r.r);
    case 'xor': return obeys(f, r.l) !== obeys(f, r.r);
    case 'any': return f.some((q) => q[r.a] === r.v);
    case 'none': return f.every((q) => q[r.a] !== r.v);
    case 'one': return f.filter((q) => q[r.a] === r.v).length === 1;
    case 'same': return f.every((q) => q[r.a] === t[r.a]);
    case 'differ': return new Set(f.map((q) => q[r.a])).size === f.length;
    case 'ends': return f[f.length - 1]![r.a] === t[r.a];
    case 'neighbours': return f.every((q, i) => i === 0 || q[r.a] !== f[i - 1]![r.a]);
    case 'sumEven': return sum() % 2 === 0;
    case 'sumOdd': return sum() % 2 === 1;
    case 'rising': return f.every((q, i) => i === 0 || q.dots > f[i - 1]!.dots);
    case 'falling': return f.every((q, i) => i === 0 || q.dots < f[i - 1]!.dots);
    case 'midMost': return f.length === 3 && f[1]!.dots > f[0]!.dots && f[1]!.dots > f[2]!.dots;
    case 'sumMin': return sum() >= r.v;
    case 'sumMax': return sum() <= r.v;
  }
}

const values = (a: Attr) => Array.from({ length: SIZES[a] }, (_, i) => (a === 'dots' ? i + 1 : i));
const IS: Rule[] = ATTRS.flatMap((a) => values(a).map((v): Rule => ({ k: 'is', a, v })));
const SIMPLE: Rule[] = [
  ...(['shape', 'fill'] as const).flatMap((a) => values(a).map((v): Rule => ({ k: 'not', a, v }))),
  { k: 'min', v: 3 }, { k: 'max', v: 2 }, { k: 'even' }, { k: 'odd' },
];
/** Two-part rules join a shape or fill with a different feature. */
const PARTS: Rule[] = [...IS.filter((r) => r.k === 'is' && r.a !== 'dots'), { k: 'min', v: 3 }, { k: 'max', v: 2 }, { k: 'even' }, { k: 'odd' }];
const feature = (r: Rule): Attr => ('a' in r ? r.a : 'dots');
const pairs = (k: 'and' | 'or' | 'xor'): Rule[] =>
  PARTS.flatMap((l, i) => PARTS.slice(i + 1).filter((r) => feature(l) !== feature(r)).map((r): Rule => ({ k, l, r })));
const rows = (n: number): Rule[] => [
  ...(['shape', 'fill'] as const).flatMap((a) => values(a).flatMap((v): Rule[] => [{ k: 'any', a, v }, { k: 'none', a, v }])),
  ...ATTRS.flatMap((a): Rule[] => (n === 2 ? [{ k: 'same', a }, { k: 'differ', a }] : [{ k: 'ends', a }, { k: 'neighbours', a }])),
  ...(n === 3 ? ATTRS.map((a): Rule => ({ k: 'differ', a })) : []),
  ...(n === 3 ? (['shape', 'fill'] as const).flatMap((a) => values(a).map((v): Rule => ({ k: 'one', a, v }))) : []),
  { k: 'sumEven' }, { k: 'sumOdd' }, { k: 'rising' }, { k: 'falling' },
  { k: 'sumMin', v: n * 3 }, { k: 'sumMax', v: n * 2 },
  ...(n === 3 ? [{ k: 'midMost' } as Rule] : []),
];

export interface Band {
  tokens: number;
  rules: Rule[];
  /** Tests allowed for three stars. */
  par: number;
}
export function bandFor(level: number): Band {
  if (level < 4) return { tokens: 1, rules: IS, par: 5 };
  if (level < 9) return { tokens: 1, rules: SIMPLE, par: 6 };
  if (level < 14) return { tokens: 1, rules: pairs('and'), par: 7 };
  if (level < 18) return { tokens: 1, rules: [...pairs('or'), ...pairs('xor')], par: 9 };
  if (level < 23) return { tokens: 2, rules: rows(2), par: 8 };
  return { tokens: 3, rules: rows(3), par: 9 };
}

export const EXAM = 6;
/** Tests allowed before you have to sort. */
export const MAX_TESTS = 14;

export interface Puzzle {
  tokens: number;
  rule: Rule;
  /** One figure that obeys the rule and one that doesn't. */
  yes: Figure;
  no: Figure;
  /** Six new figures to sort. */
  exam: Figure[];
  par: number;
}

export const key = (f: Figure) => f.map((t) => `${t.shape}${t.fill}${t.dots}`).join('|');
export function allFigures(n: number): Figure[] {
  const one: Figure[] = values('shape').flatMap((shape) => values('fill').flatMap((fill) => values('dots').map((dots) => [{ shape, fill, dots }])));
  let out = one;
  for (let i = 1; i < n; i++) out = out.flatMap((f) => one.map((t) => [...f, t[0]!]));
  return out;
}
const randomFigure = (rng: () => number, n: number): Figure =>
  Array.from({ length: n }, () => ({ shape: Math.floor(rng() * 4), fill: Math.floor(rng() * 3), dots: 1 + Math.floor(rng() * 4) }));

export function makePuzzle(rng: () => number, level: number): Puzzle {
  const b = bandFor(level);
  const rule = pick(rng, b.rules);
  const pool = b.tokens === 1 ? shuffle(rng, allFigures(1)) : Array.from({ length: 900 }, () => randomFigure(rng, b.tokens));
  const seen = new Set<string>();
  const uniq = pool.filter((f) => !seen.has(key(f)) && seen.add(key(f)));
  const good = uniq.filter((f) => obeys(f, rule));
  const bad = uniq.filter((f) => !obeys(f, rule));
  const yes = good[0]!;
  const no = bad[0]!;
  // Choose exam figures that separate this rule from the other rules it could be mistaken for.
  let rivals = b.rules.filter((r) => r !== rule && obeys(yes, r) && !obeys(no, r));
  const nYes = Math.min(good.length - 1, 2 + Math.floor(rng() * 3));
  const want = [...Array(nYes).fill(true), ...Array(EXAM - nYes).fill(false)] as boolean[];
  const used = new Set([key(yes), key(no)]);
  const exam: Figure[] = [];
  for (const w of shuffle(rng, want)) {
    const cand = (w ? good : bad).filter((f) => !used.has(key(f))).slice(0, 60);
    let best = cand[0]!;
    let most = -1;
    for (const f of cand) {
      const cut = rivals.filter((r) => obeys(f, r) !== w).length;
      if (cut > most) {
        most = cut;
        best = f;
      }
    }
    exam.push(best);
    used.add(key(best));
    rivals = rivals.filter((r) => obeys(best, r) === w);
  }
  return { tokens: b.tokens, rule, yes, no, exam, par: b.par };
}

/** Perfect sorting earns stars for few tests; one slip keeps a star. */
export function starsFor(wrong: number, tests: number, par: number): number {
  if (wrong > 1) return 0;
  if (wrong === 1) return 1;
  return tests <= par ? 3 : tests <= par + 3 ? 2 : 1;
}
