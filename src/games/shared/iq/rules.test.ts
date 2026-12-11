import { describe, expect, it } from 'vitest';
import { band, endlessStep, finalStars, LEVELS, unlockedTo } from './rules';

describe('iq rules', () => {
  it('hints cost stars but never the last one', () => {
    expect(finalStars(3, 1)).toBe(2);
    expect(finalStars(3, 9)).toBe(1);
    expect(finalStars(0, 0)).toBe(0);
  });
  it('keeps two unsolved levels open', () => {
    expect(unlockedTo([0, 0, 0, 0])).toBe(1);
    expect(unlockedTo([3, 0, 1, 0, 0])).toBe(3);
    expect(unlockedTo([1, 1, 1])).toBe(2);
  });
  it('endless climbs on good results and costs lives on poor ones', () => {
    const e = { level: 2, run: 0, lives: 3, peak: 2 };
    expect(endlessStep(e, 3)).toEqual({ level: 3, run: 0, lives: 3, peak: 3 });
    expect(endlessStep(endlessStep(e, 2), 2)).toEqual({ level: 3, run: 0, lives: 3, peak: 3 });
    expect(endlessStep(e, 1)).toEqual({ level: 1, run: 0, lives: 2, peak: 2 });
  });
  it('bands cover every level', () => {
    expect(band(0, ['a', 'b', 'c'])).toBe('a');
    expect(band(LEVELS - 1, ['a', 'b', 'c'])).toBe('c');
    expect(band(99, ['a', 'b', 'c'])).toBe('c');
  });
});
