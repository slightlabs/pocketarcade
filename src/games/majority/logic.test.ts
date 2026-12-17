import { describe, expect, it } from 'vitest';
import { act, advise, AGAINST, allSeats, create, endWeek, lead, LEVELS, need, result, seats } from './logic';
import { STRINGS } from './strings';

describe('majority', () => {
  it('names every level', () => {
    for (const s of Object.values(STRINGS)) expect(new Set(s.names).size).toBe(LEVELS.length);
  });
  it.each(LEVELS.map((_, i) => [i + 1]))('race %i is lost by waiting and can be won', (n) => {
    const idle = create(n - 1);
    expect(allSeats(idle) % 2).toBe(1);
    while (!result(idle)) endWeek(idle);
    expect(result(idle)!.won).toBe(false);
    let won = 0;
    for (let k = 1; k <= 6; k++) {
      const s = create(n - 1, k);
      while (!result(s)) {
        for (let a = advise(s, 1, s.money); a; a = advise(s, 1, s.money)) expect(act(s, a)).toBe(true);
        endWeek(s);
      }
      won += result(s)!.won ? 1 : 0;
    }
    expect(won).toBeGreaterThanOrEqual(3);
  }, 60_000);
  it('gives all of a district to whoever leads', () => {
    const s = create(0);
    s.places.forEach((p) => (p.local = -50));
    expect(seats(s)).toBe(0);
    s.places[0]!.local = 0.1;
    expect(seats(s)).toBe(s.places[0]!.seats);
    expect(need(s) * 2).toBe(allSeats(s) + 1);
  });
  it('lets rallies fade while canvassing lasts', () => {
    const s = create(0);
    s.lv = { ...s.lv, foe: 0 };
    s.foeMoney = 0;
    const base = lead(s, 0);
    act(s, { kind: 'rally', at: 0 });
    act(s, { kind: 'doors', at: 1 });
    const one = lead(s, 1);
    expect(lead(s, 0)).toBe(base + 9);
    endWeek(s);
    expect(lead(s, 0)).toBeCloseTo(base + 4.5);
    expect(lead(s, 1)).toBe(one);
  });
  it('makes adverts weaker when repeated, and annoys the opposite group', () => {
    const s = create(0);
    act(s, { kind: 'ad', at: 0 });
    const first = s.mood[0]!;
    act(s, { kind: 'ad', at: 0 });
    expect(s.mood[0]! - first).toBeLessThan(first);
    expect(s.mood[AGAINST[0]!]).toBeLessThan(0);
    act(s, { kind: 'ad', at: 1 });
    expect(act(s, { kind: 'doors', at: 1 })).toBe(false);
  });
});
