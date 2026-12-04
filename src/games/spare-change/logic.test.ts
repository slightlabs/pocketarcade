import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import { changeOf, countUp, fewest, grouped, judge, LEVELS, makeSale, sum } from './logic';
import { STRINGS } from './strings';

describe('spare change', () => {
  it('finds the fewest coins', () => {
    expect(fewest(13, LEVELS.normal.coins)).toEqual([10, 2, 1]);
    expect(fewest(88, LEVELS.normal.coins)).toEqual([50, 20, 10, 5, 2, 1]);
    expect(fewest(370, LEVELS.hard.coins)).toEqual([200, 100, 50, 20]);
    // Greedy really is fewest for these coins: check against a full search.
    for (const lvl of Object.values(LEVELS)) {
      const best = [0];
      for (let a = 1; a <= 500; a++) best[a] = Math.min(...lvl.coins.filter((c) => c <= a).map((c) => best[a - c]! + 1));
      for (let a = 1; a <= 500; a++) expect(fewest(a, lvl.coins).length).toBe(best[a]);
    }
  });

  it('counts up from the price like a shopkeeper', () => {
    const steps = countUp({ price: 37, paid: 50 }, LEVELS.normal.coins);
    expect(steps).toEqual([
      { coin: 1, to: 38 },
      { coin: 2, to: 40 },
      { coin: 10, to: 50 },
    ]);
    expect(countUp({ price: 81, paid: 100 }, LEVELS.normal.coins).map((s) => s.to)).toEqual([83, 85, 90, 100]);
    const rng = createRng(5);
    for (const diff of ['easy', 'normal', 'hard'] as const) {
      for (let k = 0; k < 300; k++) {
        const sale = makeSale(rng, diff);
        expect(sale.paid).toBeGreaterThan(sale.price);
        expect(LEVELS[diff].pays).toContain(sale.paid);
        const up = countUp(sale, LEVELS[diff].coins);
        expect(up.at(-1)!.to).toBe(sale.paid);
        expect(sum(up.map((s) => s.coin))).toBe(changeOf(sale));
      }
    }
  });

  it('scores right change, with a bonus for the fewest coins', () => {
    const sale = { price: 37, paid: 50 };
    const coins = LEVELS.normal.coins;
    expect(judge(sale, [10, 2, 1], coins)).toEqual({ right: true, fewestCoins: true, points: 15 });
    expect(judge(sale, [5, 5, 2, 1], coins)).toEqual({ right: true, fewestCoins: false, points: 10 });
    expect(judge(sale, [10, 2], coins)).toEqual({ right: false, fewestCoins: false, points: 0 });
    expect(grouped([1, 10, 1, 2])).toEqual([
      [10, 1],
      [2, 1],
      [1, 2],
    ]);
  });

  it('words the working in both languages', () => {
    expect(STRINGS.en.countUp(37, '+1 → 38, +2 → 40, +10 → 50')).toBe('Count up from 37: +1 → 38, +2 → 40, +10 → 50.');
    expect(STRINGS.es.fewest('10 + 2 + 1', 3)).toBe('Con menos monedas: 10 + 2 + 1 (3).');
  });
});
