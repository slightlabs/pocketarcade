import { describe, expect, it } from 'vitest';
import { dailyRng } from './daily';

describe('dailyRng', () => {
  it('is the same for a day and game, and differs otherwise', () => {
    const roll = (r: () => number) => [r(), r(), r()];
    expect(roll(dailyRng('2026-12-04', 'sudoku'))).toEqual(roll(dailyRng('2026-12-04', 'sudoku')));
    expect(roll(dailyRng('2026-12-04', 'sudoku'))).not.toEqual(roll(dailyRng('2026-12-05', 'sudoku')));
    expect(roll(dailyRng('2026-12-04', 'sudoku'))).not.toEqual(roll(dailyRng('2026-12-04', 'mahjong')));
  });
});
