import { pick, shuffle } from '../shared/iq/rules';

/** Ballpark: judge an amount by eye, and say how sure you are. */
export type Kind = 'dots' | 'length' | 'part' | 'angle' | 'sum' | 'times';
export interface Question {
  kind: Kind;
  truth: number;
  /** The slider runs from 0 to here. */
  max: number;
  /** Seconds it is shown; 0 stays up. */
  time: number;
  /** Numbers to add or multiply, or the known bar's length. */
  parts: number[];
  seed: number;
}
export const ROUNDS = 5;

export function kindsFor(level: number): Kind[] {
  const all: Kind[] = ['dots', 'length', 'part', 'sum', 'angle', 'times'];
  return all.slice(0, Math.min(6, 2 + Math.floor(level / 2)));
}
/** A round number for the end of the slider, well clear of the answer but giving nothing away. */
function roof(rng: () => number, truth: number): number {
  const want = truth * (1.35 + rng() * 1.1);
  const unit = 10 ** Math.floor(Math.log10(want));
  return Math.ceil(want / unit * 2) / 2 * unit;
}
function question(rng: () => number, level: number, kind: Kind): Question {
  const between = (a: number, b: number) => a + Math.floor(rng() * (b - a + 1));
  const hard = Math.min(1, level / 29);
  const q = { kind, parts: [] as number[], seed: Math.floor(rng() * 1e9), time: 0 };
  if (kind === 'dots') {
    const truth = between(12 + Math.round(hard * 15), 40 + Math.round(hard * 90));
    return { ...q, truth, max: roof(rng, truth), time: 2.5 - hard * 1.4 };
  }
  if (kind === 'length') {
    const truth = between(15, 95);
    const known = pick(rng, [10, 20, 25]);
    return { ...q, truth, parts: [known], max: 100 };
  }
  if (kind === 'part') return { ...q, truth: between(8, 92), max: 100, time: 3 - hard * 1.5 };
  if (kind === 'angle') return { ...q, truth: between(12, 172), max: 180 };
  if (kind === 'sum') {
    const parts = Array.from({ length: 4 + Math.round(hard * 4) }, () => between(11, 99));
    const truth = parts.reduce((a, b) => a + b, 0);
    return { ...q, parts, truth, max: roof(rng, truth), time: 5 };
  }
  const parts = [between(12, 49 + Math.round(hard * 40)), between(12, 39)];
  const truth = parts[0]! * parts[1]!;
  return { ...q, parts, truth, max: roof(rng, truth), time: 5 };
}
export function makeQuestions(rng: () => number, level: number): Question[] {
  const kinds = kindsFor(level);
  const order: Kind[] = [];
  while (order.length < ROUNDS) order.push(...shuffle(rng, kinds));
  return order.slice(0, ROUNDS).map((k) => question(rng, level, k));
}

/** Points for a range: up to 100 for a narrow one that holds the answer, nothing for one that doesn't. */
export function points(q: Pick<Question, 'truth' | 'max'>, lo: number, hi: number): number {
  if (q.truth < lo || q.truth > hi) return 0;
  const wide = Math.max(q.truth * 0.8, q.max * 0.3);
  return Math.round(Math.max(5, 100 * (1 - (hi - lo) / wide)));
}
export function starsFor(mean: number): number {
  return mean >= 55 ? 3 : mean >= 38 ? 2 : mean >= 20 ? 1 : 0;
}
