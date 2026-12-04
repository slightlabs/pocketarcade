import { describe, expect, it } from 'vitest';
import { allDailyDone, dailyDoneOn, markDailyDone } from './daily';
import { parseDay } from '../games/shared/daily';

describe('daily done log', () => {
  it('records each game once per day', () => {
    markDailyDone('2026-12-01', 'sudoku');
    markDailyDone('2026-12-01', 'sudoku');
    markDailyDone('2026-12-01', 'mahjong');
    markDailyDone('2026-12-02', 'prism');
    expect(dailyDoneOn('2026-12-01')).toEqual(['sudoku', 'mahjong']);
    expect(dailyDoneOn('2026-12-03')).toEqual([]);
    expect(Object.keys(allDailyDone())).toContain('2026-12-02');
  });

  it('parses only real dates', () => {
    expect(parseDay('2026-12-04')?.getDate()).toBe(4);
    expect(parseDay('2026-02-30')).toBeNull();
    expect(parseDay('12/04/2026')).toBeNull();
  });
});
