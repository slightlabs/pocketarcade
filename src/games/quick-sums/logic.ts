/**
 * Quick Sums rules: answer as many questions as you can in 60 seconds.
 * - Modes: times tables (× and ÷ facts), mixed (+ − × ÷, getting harder as
 *   you go) and fractions (pick the answer from four).
 * - Typed answers are checked as soon as they have enough digits: no Enter key.
 * - Each correct answer scores 10, plus a bonus for the current streak (up to
 *   +10). A wrong answer shows the right one and resets the streak.
 */

import { createRng } from '../shared/math';

export type Mode = 'tables' | 'mixed' | 'fractions';
export const DURATION_S = 60;

export interface TypedQuestion {
  kind: 'typed';
  /** Tokens to show, e.g. ['7', '×', '8']. */
  text: string[];
  answer: number;
}

export interface ChoiceQuestion {
  kind: 'choice';
  /** Tokens to show; fractions are written 'a/b'. */
  text: string[];
  options: string[];
  answer: number;
}

export type Question = TypedQuestion | ChoiceQuestion;

export const modeFromVariant = (v: string): Mode => (v === 'tables' || v === 'fractions' ? v : 'mixed');

const int = (rng: () => number, lo: number, hi: number) => lo + Math.floor(rng() * (hi - lo + 1));
const pick = <T>(arr: readonly T[], rng: () => number): T => arr[Math.floor(rng() * arr.length)]!;

/** Difficulty tier from how many you've answered correctly so far. */
export const tierFor = (correct: number) => Math.min(4, Math.floor(correct / 5));

const TABLES_BY_TIER = [
  [2, 5, 10],
  [2, 3, 4, 5, 10],
  [2, 3, 4, 5, 6, 7, 8, 9, 10],
  [3, 4, 6, 7, 8, 9, 11, 12],
  [6, 7, 8, 9, 11, 12],
];

function fact(rng: () => number, tables: number[], max = 12): TypedQuestion {
  const a = pick(tables, rng);
  const b = int(rng, 2, max);
  if (rng() < 0.35) return { kind: 'typed', text: [String(a * b), '÷', String(a)], answer: b };
  return rng() < 0.5 ? { kind: 'typed', text: [String(a), '×', String(b)], answer: a * b } : { kind: 'typed', text: [String(b), '×', String(a)], answer: a * b };
}

export function makeTables(rng: () => number, tier: number): TypedQuestion {
  return fact(rng, TABLES_BY_TIER[tier]!);
}

export function makeMixed(rng: () => number, tier: number): TypedQuestion {
  const add = (max: number): TypedQuestion => {
    const a = int(rng, 1, max);
    const b = int(rng, 1, max);
    if (rng() < 0.5) return { kind: 'typed', text: [String(a), '+', String(b)], answer: a + b };
    const [hi, lo] = a >= b ? [a, b] : [b, a];
    return { kind: 'typed', text: [String(hi), '−', String(lo)], answer: hi - lo };
  };
  switch (tier) {
    case 0:
      return add(10);
    case 1:
      return rng() < 0.7 ? add(50) : fact(rng, [2, 3, 4, 5], 5);
    case 2:
      return rng() < 0.4 ? add(99) : fact(rng, [2, 3, 4, 5, 6, 7, 8, 9, 10], 10);
    case 3:
      return rng() < 0.4 ? add(250) : fact(rng, [3, 4, 6, 7, 8, 9, 11, 12]);
    default: {
      const r = rng();
      if (r < 0.35) {
        // Missing number: ? × 7 = 56
        const a = int(rng, 3, 12);
        const b = int(rng, 3, 12);
        return { kind: 'typed', text: ['?', '×', String(a), '=', String(a * b)], answer: b };
      }
      if (r < 0.7) {
        // Two steps, times first: 3 × 4 + 5
        const a = int(rng, 2, 9);
        const b = int(rng, 2, 9);
        const c = int(rng, 1, 20);
        return rng() < 0.5 || a * b <= c
          ? { kind: 'typed', text: [String(a), '×', String(b), '+', String(c)], answer: a * b + c }
          : { kind: 'typed', text: [String(a), '×', String(b), '−', String(c)], answer: a * b - c };
      }
      return add(500);
    }
  }
}

// ---------------------------------------------------------------- fractions

export const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
export function simplest(n: number, d: number): string {
  const g = gcd(n, d);
  return d / g === 1 ? String(n / g) : `${n / g}/${d / g}`;
}

function shuffle<T>(arr: T[], rng: () => number): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j]!, arr[i]!];
  }
  return arr;
}

/** Numeric value of '3/4' or '5'. */
export function fractionValue(s: string): number {
  const [n, d] = s.split('/').map(Number);
  return d ? n! / d : n!;
}

function choice(text: string[], answer: string, wrong: string[], rng: () => number): ChoiceQuestion {
  const opts = [answer];
  // Compare values, not spellings: 2/4 and 1/2 are the same answer.
  const add = (o: string) => {
    const v = fractionValue(o);
    if (v > 0 && opts.length < 4 && !opts.some((x) => Math.abs(fractionValue(x) - v) < 1e-9)) opts.push(o);
  };
  wrong.forEach(add);
  for (let k = 1; opts.length < 4; k++) add(`${k}/${k + 3}`);
  const options = shuffle(opts, rng);
  return { kind: 'choice', text, options, answer: options.indexOf(answer) };
}

export function makeFraction(rng: () => number, tier: number): ChoiceQuestion {
  const kinds = tier === 0 ? ['simplify', 'same'] : tier === 1 ? ['simplify', 'same', 'of'] : ['simplify', 'of', 'unlike', 'unlike'];
  const kind = pick(kinds, rng);
  if (kind === 'simplify') {
    const d = pick([3, 4, 5, 6, 8], rng);
    const n = int(rng, 1, d - 1);
    const k = int(rng, 2, tier >= 2 ? 6 : 4);
    const ans = simplest(n, d);
    return choice([`${n * k}/${d * k}`, '='], ans, [`${n}/${d * k}`, `${n * k}/${d}`, simplest(n + 1, d), simplest(n, d + 1)], rng);
  }
  if (kind === 'same') {
    const d = pick([4, 5, 6, 8, 10], rng);
    const a = int(rng, 1, d - 2);
    const b = int(rng, 1, d - 1 - a);
    return choice([`${a}/${d}`, '+', `${b}/${d}`], simplest(a + b, d), [`${a + b}/${d + d}`, simplest(a + b + 1, d), simplest(Math.abs(a - b) || 1, d)], rng);
  }
  if (kind === 'of') {
    const d = pick([2, 3, 4, 5, 10], rng);
    const n = int(rng, 1, d - 1);
    const whole = d * int(rng, 2, 10);
    const ans = (whole / d) * n;
    return choice([`${n}/${d}`, 'of', String(whole)], String(ans), [String(whole / d), String(ans + whole / d), String(whole - ans), String(ans * 2)], rng);
  }
  // Unlike denominators: 1/2 + 1/4
  const pairs: [number, number][] = [
    [2, 4],
    [2, 3],
    [3, 6],
    [4, 8],
    [2, 6],
    [3, 4],
    [2, 5],
  ];
  const [d1, d2] = pick(pairs, rng);
  const a = int(rng, 1, d1 - 1);
  const b = int(rng, 1, d2 - 1);
  const num = a * d2 + b * d1;
  const den = d1 * d2;
  return choice([`${a}/${d1}`, '+', `${b}/${d2}`], simplest(num, den), [`${a + b}/${d1 + d2}`, simplest(num + 1, den), simplest(a + b, d2), simplest(num, den + d1)], rng);
}

export function makeQuestion(mode: Mode, rng: () => number, correct: number): Question {
  const tier = tierFor(correct);
  if (mode === 'tables') return makeTables(rng, tier);
  if (mode === 'fractions') return makeFraction(rng, tier);
  return makeMixed(rng, tier);
}

/** Check typed digits: 'right', 'wrong' once there are enough digits, else 'wait'. */
export function checkTyped(q: TypedQuestion, typed: string): 'right' | 'wrong' | 'wait' {
  if (!typed) return 'wait';
  if (Number(typed) === q.answer) return 'right';
  return typed.length >= String(q.answer).length ? 'wrong' : 'wait';
}

export const pointsFor = (streak: number) => 10 + Math.min(streak, 10);

/** Full worked line (with `of` translated), e.g. '7 × 8 = 56', '8 × 7 = 56' for '? × 7 = 56', or '6/8 = 3/4'. */
export function solutionText(q: Question, of = 'of'): string {
  const ans = q.kind === 'typed' ? String(q.answer) : q.options[q.answer]!;
  const tokens = q.text.map((tok) => (tok === 'of' ? of : tok));
  if (tokens.includes('?')) return tokens.join(' ').replace('?', ans);
  if (tokens[tokens.length - 1] === '=') return `${tokens.join(' ')} ${ans}`;
  return `${tokens.join(' ')} = ${ans}`;
}

/**
 * What a question practises, for progress: the times table ('x7', by the larger
 * factor), the kind of sum in Mixed, or the kind of fraction question.
 */
export function topicOf(q: Question, mode: Mode): string {
  const t = q.text;
  if (q.kind === 'choice') {
    if (t.includes('of')) return 'of';
    if (t[t.length - 1] === '=') return 'simplify';
    return t[0]!.split('/')[1] === t[2]!.split('/')[1] ? 'same' : 'unlike';
  }
  if (t[0] === '?') return 'missing';
  if (t.length === 5) return 'twostep';
  const a = Number(t[0]);
  const b = Number(t[2]);
  if (mode === 'tables') return `x${t[1] === '÷' ? Math.max(b, a / b) : Math.max(a, b)}`;
  return { '+': 'add', '−': 'sub', '×': 'mul', '÷': 'div' }[t[1]!] ?? 'other';
}

/**
 * Question number `n` of a run. Each has its own random numbers, so players with
 * the same seed get the same questions even if one of them slips on the way.
 */
export function questionAt(mode: Mode, seed: number, n: number, correct: number): Question {
  return makeQuestion(mode, createRng((seed ^ Math.imul(n + 1, 0x9e3779b1)) >>> 0), correct);
}
