import { describe, expect, it } from 'vitest';
import { act, advise, create, income, LEVELS, nextDay, result, sickTotal } from './logic';
import { STRINGS } from './strings';

describe('fever map', () => {
  it('names every level', () => {
    for (const s of Object.values(STRINGS)) expect(new Set(s.names).size).toBe(LEVELS.length);
  });
  it.each(LEVELS.map((_, i) => [i + 1]))('outbreak %i joins every town, wins if ignored and can be beaten', (n) => {
    const idle = create(n - 1);
    const seen = new Set([0]);
    for (const c of seen) for (const r of idle.roads) if (r.a === c || r.b === c) seen.add(r.a === c ? r.b : r.a);
    expect(seen.size).toBe(idle.towns.length);
    while (!result(idle)) nextDay(idle);
    expect(result(idle)!.won).toBe(false);
    const s = create(n - 1);
    for (let k = 0; !result(s); k++) {
      const a = k < 40 ? advise(s) : null;
      if (a) act(s, a);
      else {
        nextDay(s);
        k = 0;
      }
      expect(s.day).toBeLessThan(150);
      for (const t of s.towns) expect(t.sick >= 0 && t.sick + t.safe <= t.people + 0.01).toBe(true);
    }
    expect(result(s)!.won).toBe(true);
    expect(result(s)!.stars).toBeGreaterThanOrEqual(2);
  }, 60_000);
  it('travels only along open roads', () => {
    const s = create(0);
    s.towns.forEach((t) => (t.sick = 0));
    const { a, b } = s.roads[0]!;
    s.towns[a]!.sick = 40;
    for (const r of s.roads) r.shut = true;
    nextDay(s);
    expect(s.towns[b]!.sick).toBe(0);
    s.roads[0]!.shut = false;
    nextDay(s);
    expect(s.towns[b]!.sick).toBeGreaterThan(0);
  });
  it('spends money, and closed roads and clinics cost more each day', () => {
    const s = create(0);
    s.money = 40;
    const was = income(s);
    expect(act(s, { kind: 'clinic', at: 0 })).toBe(true);
    expect(act(s, { kind: 'road', at: 0 })).toBe(true);
    expect(income(s)).toBe(was - 2);
    expect(act(s, { kind: 'vaccine', at: 1 })).toBe(true);
    expect(s.towns[1]!.safe).toBeGreaterThan(30);
    s.money = 0;
    expect(act(s, { kind: 'lab' })).toBe(false);
  });
  it('wins when the cure is ready', () => {
    const s = create(0);
    s.cure = 100;
    expect(sickTotal(s)).toBeGreaterThan(1);
    expect(result(s)).toMatchObject({ won: true, cure: true });
  });
});
