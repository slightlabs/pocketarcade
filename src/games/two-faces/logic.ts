import { pick, shuffle } from '../shared/iq/rules';

/**
 * Two Faces: everyone on the island either always tells the truth or always lies.
 * From what they say, work out who is who. On the last levels one of them is the
 * Trickster, whose words prove nothing either way.
 */
export type Kind = 'true' | 'liar' | 'trick';
export type Claim =
  | { k: 'is'; a: number; v: 'true' | 'liar' }
  | { k: 'same' | 'differ'; a: number; b: number }
  | { k: 'exactly' | 'atLeast'; n: number }
  | { k: 'either' | 'both'; a: number; b: number }
  | { k: 'would'; a: number; b: number; v: 'true' | 'liar' };

export interface Puzzle {
  n: number;
  trickster: boolean;
  claims: Claim[];
  answer: Kind[];
}

export function holds(c: Claim, w: Kind[]): boolean {
  switch (c.k) {
    case 'is': return w[c.a] === c.v;
    case 'same': return w[c.a] === w[c.b];
    case 'differ': return w[c.a] !== w[c.b];
    case 'exactly': return w.filter((x) => x === 'liar').length === c.n;
    case 'atLeast': return w.filter((x) => x === 'liar').length >= c.n;
    case 'either': return w[c.a] === 'liar' || w[c.b] === 'liar';
    case 'both': return w[c.a] === 'liar' && w[c.b] === 'liar';
    // "Ana would say that Beto lies": a truth-teller would say it only if it is so, a liar only if it isn't.
    case 'would': return (w[c.b] === c.v) === (w[c.a] === 'true');
  }
}
/** Whether a speaker's words fit what they are. */
export const fits = (i: number, p: Pick<Puzzle, 'claims'>, w: Kind[]) => w[i] === 'trick' || holds(p.claims[i]!, w) === (w[i] === 'true');

/** Every way the islanders could be, given how many there are. */
export function worlds(n: number, trickster: boolean): Kind[][] {
  let out: Kind[][] = [[]];
  for (let i = 0; i < n; i++) out = out.flatMap((w) => (['true', 'liar'] as Kind[]).map((k) => [...w, k]));
  if (!trickster) return out;
  const seen = new Set<string>();
  return out
    .flatMap((w) => w.map((_, i) => w.map((k, j): Kind => (i === j ? 'trick' : k))))
    .filter((w) => !seen.has(w.join()) && !!seen.add(w.join()));
}
export const solutions = (p: Pick<Puzzle, 'n' | 'trickster' | 'claims'>) => worlds(p.n, p.trickster).filter((w) => w.every((_, i) => fits(i, p, w)));

type ClaimKind = Claim['k'];
export interface Band {
  n: number;
  kinds: ClaimKind[];
  trickster: boolean;
}
export function bandFor(level: number): Band {
  const kinds: ClaimKind[] = ['is', 'is', 'same', 'differ'];
  if (level < 3) return { n: 2, kinds: ['is', 'same', 'differ', 'either', 'both'], trickster: false };
  if (level < 7) return { n: 3, kinds, trickster: false };
  kinds.push('exactly', 'atLeast');
  if (level < 11) return { n: 4, kinds, trickster: false };
  kinds.push('either', 'both');
  if (level < 15) return { n: 5, kinds, trickster: false };
  kinds.push('would', 'would');
  if (level < 19) return { n: 6, kinds, trickster: false };
  if (level < 23) return { n: 7, kinds, trickster: false };
  const plain = kinds.filter((k) => k !== 'would');
  return { n: level < 26 ? 4 : level < 29 ? 5 : 6, kinds: plain, trickster: true };
}

function randomClaim(rng: () => number, speaker: number, b: Band): Claim {
  const others = shuffle(rng, Array.from({ length: b.n }, (_, i) => i).filter((i) => i !== speaker));
  const v = rng() < 0.5 ? 'true' : 'liar';
  const x = others[0]!;
  // With two islanders, claims about a pair must include the speaker.
  const y = others[1] ?? speaker;
  const k = pick(rng, b.kinds);
  switch (k) {
    case 'is': return { k, a: x, v };
    case 'would': return { k, a: x, b: y, v };
    case 'exactly': return { k, n: 1 + Math.floor(rng() * (b.n - 1)) };
    case 'atLeast': return { k, n: 2 + Math.floor(rng() * Math.max(1, b.n - 2)) };
    default: {
      const withMe = b.n === 2 || rng() < 0.35;
      return withMe ? { k, a: speaker, b: x } : { k, a: Math.min(x, y), b: Math.max(x, y) };
    }
  }
}

export function makePuzzle(rng: () => number, level: number): Puzzle {
  const b = bandFor(level);
  const all = worlds(b.n, b.trickster);
  for (;;) {
    const answer = pick(rng, all);
    if (b.n > 2 && (answer.every((k) => k === 'true') || answer.every((k) => k === 'liar'))) continue;
    const claims: Claim[] = [];
    for (let i = 0; i < b.n; i++) {
      for (let t = 0; t < 60; t++) {
        const c = randomClaim(rng, i, b);
        // Two people saying the very same thing is dull, and so is naming yourself alone.
        if (claims.some((q) => JSON.stringify(q) === JSON.stringify(c))) continue;
        if (answer[i] === 'trick' || holds(c, answer) === (answer[i] === 'true')) {
          claims.push(c);
          break;
        }
      }
    }
    if (claims.length < b.n) continue;
    const p: Puzzle = { n: b.n, trickster: b.trickster, claims, answer };
    if (solutions(p).length === 1) return p;
  }
}

/** Stars by how many wrong checks came first; the third one ends it. */
export const starsFor = (wrong: number) => Math.max(0, 3 - wrong);
