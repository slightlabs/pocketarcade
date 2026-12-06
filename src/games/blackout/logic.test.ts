import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import { BASE, SIZE, allOff, generate, points, press, solve } from './logic';

describe('blackout', () => {
  it('toggles a cell and its neighbours', () => {
    const l = new Array<boolean>(9).fill(false);
    press(3, l, 4);
    expect(l.map(Number).join('')).toBe('010111010');
    press(3, l, 0);
    expect(l.map(Number).join('')).toBe('100011010');
  });

  it('solves with the fewest presses', () => {
    const n = 5;
    const l = new Array<boolean>(25).fill(false);
    press(n, l, 7);
    press(n, l, 18);
    const sol = solve(n, l)!;
    expect(sol.filter(Boolean).length).toBe(2);
    sol.forEach((on, i) => on && press(n, l, i));
    expect(allOff(l)).toBe(true);
  });

  it('reports unsolvable 5×5 boards', () => {
    // A single lit corner can't be cleared on 5×5.
    const l = new Array<boolean>(25).fill(false);
    l[0] = true;
    expect(solve(5, l)).toBeNull();
  });

  it('generates solvable boards with a sensible par', () => {
    const rng = createRng(4);
    for (const level of ['easy', 'normal', 'hard'] as const) {
      for (let k = 0; k < 5; k++) {
        const b = generate(level, rng);
        expect(b.n).toBe(SIZE[level]);
        expect(allOff(b.lights)).toBe(false);
        const sol = solve(b.n, b.lights)!;
        expect(sol.filter(Boolean).length).toBe(b.par);
        const l = [...b.lights];
        sol.forEach((on, i) => on && press(b.n, l, i));
        expect(allOff(l)).toBe(true);
      }
    }
  });

  it('scores par and hints', () => {
    expect(points('normal', 7, 7, 0)).toBe(BASE.normal * 2);
    expect(points('normal', 14, 7, 0)).toBe(BASE.normal * 1.5);
    expect(points('easy', 4, 4, 1)).toBe(BASE.easy * 2 - 10);
  });
});
