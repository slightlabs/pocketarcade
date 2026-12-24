import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import { checkTyped, makeFraction, makeMixed, makeQuestion, makeTables, modeFromVariant, pointsFor, questionAt, simplest, solutionText, tierFor, topicOf } from './logic';
import { STRINGS } from './strings';

const value = (s: string) => {
  const [n, d] = s.split('/').map(Number);
  return d ? n! / d : n!;
};

/** Evaluate a typed question's tokens (only × binds tighter, as in the game). */
function evaluate(text: string[]): number {
  if (text.includes('=')) {
    // "? × a = c"
    return Number(text[4]) / Number(text[2]);
  }
  const ops: Record<string, (a: number, b: number) => number> = { '+': (a, b) => a + b, '−': (a, b) => a - b, '×': (a, b) => a * b, '÷': (a, b) => a / b };
  const toks = [...text];
  for (let i = 1; i < toks.length; i += 2) {
    if (toks[i] === '×' || toks[i] === '÷') {
      toks.splice(i - 1, 3, String(ops[toks[i]!]!(Number(toks[i - 1]), Number(toks[i + 1]))));
      i -= 2;
    }
  }
  let acc = Number(toks[0]);
  for (let i = 1; i < toks.length; i += 2) acc = ops[toks[i]!]!(acc, Number(toks[i + 1]));
  return acc;
}

describe('quick sums logic', () => {
  it('asks whole-number questions with correct answers at every tier', () => {
    const rng = createRng(9);
    for (let tier = 0; tier <= 4; tier++) {
      for (let k = 0; k < 300; k++) {
        for (const q of [makeMixed(rng, tier), makeTables(rng, tier)]) {
          expect(Number.isInteger(q.answer)).toBe(true);
          expect(q.answer).toBeGreaterThanOrEqual(0);
          expect(evaluate(q.text)).toBe(q.answer);
        }
      }
    }
  });

  it('fraction questions have exactly one right option', () => {
    const rng = createRng(4);
    for (let tier = 0; tier <= 4; tier++) {
      for (let k = 0; k < 300; k++) {
        const q = makeFraction(rng, tier);
        expect(q.options).toHaveLength(4);
        expect(new Set(q.options.map(value)).size).toBe(4);
        const [a, op, b] = q.text;
        const expected = op === '+' ? value(a!) + value(b!) : op === 'of' ? value(a!) * Number(b) : value(a!);
        expect(value(q.options[q.answer]!)).toBeCloseTo(expected, 9);
      }
    }
  });

  it('simplifies fractions', () => {
    expect(simplest(6, 8)).toBe('3/4');
    expect(simplest(4, 2)).toBe('2');
    expect(simplest(5, 7)).toBe('5/7');
  });

  it('checks typed answers once there are enough digits', () => {
    const q = { kind: 'typed' as const, text: ['7', '×', '8'], answer: 56 };
    expect(checkTyped(q, '')).toBe('wait');
    expect(checkTyped(q, '5')).toBe('wait');
    expect(checkTyped(q, '56')).toBe('right');
    expect(checkTyped(q, '54')).toBe('wrong');
    expect(checkTyped({ ...q, answer: 6 }, '6')).toBe('right');
    expect(solutionText(q)).toBe('7 × 8 = 56');
    expect(solutionText({ kind: 'typed', text: ['?', '×', '7', '=', '56'], answer: 8 })).toBe('8 × 7 = 56');
    expect(solutionText({ kind: 'choice', text: ['6/8', '='], options: ['1/2', '3/4'], answer: 1 })).toBe('6/8 = 3/4');
    expect(solutionText({ kind: 'choice', text: ['3/4', 'of', '20'], options: ['15'], answer: 0 }, 'de')).toBe('3/4 de 20 = 15');
  });

  it('gets harder as you go and rewards streaks', () => {
    expect(tierFor(0)).toBe(0);
    expect(tierFor(5)).toBe(1);
    expect(tierFor(100)).toBe(4);
    expect(pointsFor(0)).toBe(10);
    expect(pointsFor(50)).toBe(20);
    expect(modeFromVariant('')).toBe('mixed');
    expect(makeQuestion('fractions', createRng(1), 0).kind).toBe('choice');
  });

  it('names what each question practises', () => {
    expect(topicOf({ kind: 'typed', text: ['7', '×', '8'], answer: 56 }, 'tables')).toBe('x8');
    expect(topicOf({ kind: 'typed', text: ['56', '÷', '7'], answer: 8 }, 'tables')).toBe('x8');
    expect(topicOf({ kind: 'typed', text: ['56', '÷', '7'], answer: 8 }, 'mixed')).toBe('div');
    expect(topicOf({ kind: 'typed', text: ['40', '−', '12'], answer: 28 }, 'mixed')).toBe('sub');
    expect(topicOf({ kind: 'typed', text: ['?', '×', '7', '=', '56'], answer: 8 }, 'mixed')).toBe('missing');
    expect(topicOf({ kind: 'typed', text: ['3', '×', '4', '+', '5'], answer: 17 }, 'mixed')).toBe('twostep');
    expect(topicOf({ kind: 'choice', text: ['3/4', 'of', '20'], options: [], answer: 0 }, 'fractions')).toBe('of');
    expect(topicOf({ kind: 'choice', text: ['6/8', '='], options: [], answer: 0 }, 'fractions')).toBe('simplify');
    expect(topicOf({ kind: 'choice', text: ['1/5', '+', '2/5'], options: [], answer: 0 }, 'fractions')).toBe('same');
    expect(topicOf({ kind: 'choice', text: ['1/2', '+', '1/4'], options: [], answer: 0 }, 'fractions')).toBe('unlike');
    // Every generated question gets a topic with a name in both languages.
    const rng = createRng(3);
    for (const mode of ['tables', 'mixed', 'fractions'] as const) {
      for (let k = 0; k < 400; k++) {
        const t = topicOf(makeQuestion(mode, rng, k % 40), mode);
        expect(t).not.toBe('other');
        for (const l of [STRINGS.en, STRINGS.es, STRINGS.zh]) expect(l.topic(t)).not.toBe(t);
      }
    }
  });
});

describe('a challenge', () => {
  it('asks the same questions, whatever was answered before', () => {
    for (const mode of ['tables', 'mixed', 'fractions'] as const) {
      const run = (seed: number, order: number[]) => new Map(order.map((n) => [n, JSON.stringify(questionAt(mode, seed, n, 3))]));
      const a = run(7, [0, 1, 2, 3, 4, 5, 6, 7]);
      const b = run(7, [7, 5, 3, 1, 0, 2, 4, 6]);
      for (const [n, q] of a) expect(b.get(n)).toBe(q);
      expect(new Set(a.values()).size).toBeGreaterThan(5);
      expect([...run(8, [0, 1, 2, 3]).values()]).not.toEqual([...a.values()].slice(0, 4));
    }
  });
});
