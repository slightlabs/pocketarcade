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

describe('corner shop', () => {
  it('every day makes fair sales: baskets add up, extras round the change, low tills still work', async () => {
    const { DAYS, LEVELS, changeOf, fewestWith, makeDaySale } = await import('./logic');
    const rng = createRng(21);
    const seen = new Set<string>();
    DAYS.forEach((day) => {
      for (let k = 0; k < day.customers * 4; k++) {
        const s = makeDaySale(rng, day, k % day.customers);
        const coins = LEVELS[day.level].coins;
        expect(changeOf(s)).toBeGreaterThan(0);
        if (s.items) {
          seen.add('basket');
          expect(s.items.reduce((a, b) => a + b, 0)).toBe(s.price);
          expect(s.items.every((v) => v > 0)).toBe(true);
        }
        if (s.extra) {
          seen.add('extra');
          expect(changeOf(s) % 5).toBe(0);
        }
        if (s.stock) {
          seen.add('low');
          const way = fewestWith(changeOf(s), coins, s.stock)!;
          expect(way.reduce((a, b) => a + b, 0)).toBe(changeOf(s));
          for (const [c, n] of Object.entries(s.stock)) expect(way.filter((x) => x === Number(c)).length).toBeLessThanOrEqual(n);
        }
      }
    });
    expect([...seen].sort()).toEqual(['basket', 'extra', 'low']);
  });

  it('fewestWith finds the best way round a missing coin', async () => {
    const { fewestWith } = await import('./logic');
    expect(fewestWith(15, [1, 2, 5, 10], { 10: 0 })).toEqual([5, 5, 5]);
    expect(fewestWith(15, [1, 2, 5, 10])).toEqual([10, 5]);
    expect(fewestWith(3, [2, 5], {})).toBeNull();
  });

  it('judges the fewest coins against the till', async () => {
    const { judge } = await import('./logic');
    const sale = { price: 5, paid: 20, stock: { 10: 0 } };
    expect(judge(sale, [5, 5, 5], [1, 2, 5, 10]).fewestCoins).toBe(true);
  });

  it('day stars', async () => {
    const { DAYS, dayStars } = await import('./logic');
    const d = DAYS[0]!;
    expect(dayStars(d, d.customers, d.customers)).toBe(3);
    expect(dayStars(d, d.customers - 1, 0)).toBe(2);
    expect(dayStars(d, 1, 0)).toBe(0);
  });
});
