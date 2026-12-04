import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import { STRINGS } from './strings';
import { balanced, checkGuess, countSolutions, generatePuzzle, itemCount, PUZZLES, puzzlePoints, shapesFor, solveSteps, type Scale } from './logic';

const side = (shapes: number[], weight = 0) => ({ shapes, weight });

describe('balance bench logic', () => {
  it('counts the weight assignments that balance every scale', () => {
    // 2 triangles = 10; triangle + circle = 8  →  triangle 5, circle 3
    const scales: Scale[] = [
      { left: side([2, 0]), right: side([0, 0], 10) },
      { left: side([1, 1]), right: side([0, 0], 8) },
    ];
    expect(countSolutions(scales, 2)).toBe(1);
    expect(countSolutions(scales.slice(1), 2)).toBe(2); // stops counting at the limit
    expect(balanced(scales[1]!, [5, 3])).toBe(true);
    expect(solveSteps({ weights: [5, 3], scales })).toEqual([
      '2 triangles = 10: 2 triangles weigh 10, so one weighs 5.',
      'A triangle (5) + a circle = 8: a circle weighs 3.',
    ]);
  });

  it('generates puzzles with exactly one answer at every level', () => {
    for (const diff of ['easy', 'normal', 'hard'] as const) {
      const rng = createRng(21);
      for (let round = 0; round < 8; round++) {
        for (let i = 0; i < PUZZLES; i++) {
          const p = generatePuzzle(rng, diff, i);
          const k = shapesFor(diff, i);
          expect(p.weights).toHaveLength(k);
          expect(p.weights.every((w) => w >= 1 && w <= 9)).toBe(true);
          expect(p.scales.every((sc) => balanced(sc, p.weights))).toBe(true);
          expect(p.scales.every((sc) => itemCount(sc.left) <= 5 && itemCount(sc.right) <= 5)).toBe(true);
          expect(countSolutions(p.scales, k)).toBe(1);
          // Easy and Normal can always be explained one shape at a time; Hard by comparing scales too.
          if (diff !== 'hard') expect(solveSteps(p, false)).toHaveLength(k);
          else expect(solveSteps(p)!.length).toBeLessThanOrEqual(k + 1);
        }
      }
    }
  });

  it('explains hard puzzles by comparing scales', () => {
    // T + C + 2S = 13 and T + 2S = 7 → a circle weighs 6; then T + 2C = 17 → T = 5, S = 1
    const scales: Scale[] = [
      { left: side([1, 2, 0]), right: side([0, 0, 0], 17) },
      { left: side([1, 1, 2]), right: side([0, 0, 0], 13) },
      { left: side([1, 0, 2]), right: side([0, 0, 0], 7) },
    ];
    const steps = solveSteps({ weights: [5, 6, 1], scales })!;
    expect(steps[0]).toBe('Compare scale 2 with scale 3: the extra circle on scale 2 makes up a difference of 6, so a circle weighs 6.');
    // The circle is settled by the comparison itself; then the triangle, then the square.
    expect(steps).toHaveLength(3);
    expect(steps[1]).toBe('A triangle + 2 circles (12) = 17: a triangle weighs 5.');
    expect(solveSteps({ weights: [5, 6, 1], scales }, false)).toBeNull();
  });

  it('marks wrong guesses and scores fewer points after wrong checks', () => {
    const p = { weights: [5, 3], scales: [] };
    expect(checkGuess(p, [5, 4])).toEqual([false, true]);
    expect(puzzlePoints(0)).toBe(100);
    expect(puzzlePoints(2)).toBe(50);
    expect(puzzlePoints(9)).toBe(25);
  });

  it('explains the steps in Spanish, with articles and plurals', () => {
    const es = STRINGS.es.steps;
    const scales: Scale[] = [
      { left: side([2, 0]), right: side([0, 0], 10) },
      { left: side([1, 1]), right: side([0, 0], 8) },
    ];
    expect(solveSteps({ weights: [5, 3], scales }, true, es)).toEqual([
      '2 triángulos = 10: 2 triángulos pesan 10, así que uno pesa 5.',
      'Un triángulo (5) + un círculo = 8: un círculo pesa 3.',
    ]);
    const hard: Scale[] = [
      { left: side([1, 2, 0]), right: side([0, 0, 0], 17) },
      { left: side([1, 1, 2]), right: side([0, 0, 0], 13) },
      { left: side([1, 0, 2]), right: side([0, 0, 0], 7) },
    ];
    expect(solveSteps({ weights: [5, 6, 1], scales: hard }, true, es)![0]).toBe(
      'Compara la balanza 2 con la balanza 3: lo que la balanza 2 tiene de más (un círculo) pesa 6, así que un círculo pesa 6.',
    );
    expect(es.some(3, 1)).toBe('una estrella');
    expect(es.equation('2 estrellas', '8', 3, 2, 4)).toBe('2 estrellas = 8: 2 estrellas pesan 8, así que una pesa 4.');
  });
});
