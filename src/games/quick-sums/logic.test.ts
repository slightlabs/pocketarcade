import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import { checkTyped, makeFraction, makeMixed, makeQuestion, makeTables, modeFromVariant, pointsFor, simplest, solutionText, tierFor } from './logic';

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
});
