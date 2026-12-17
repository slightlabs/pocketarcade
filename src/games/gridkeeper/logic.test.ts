import { describe, expect, it } from 'vitest';
import { ask, create, LEVELS, plan, preview, RATE, range, result, run, turns } from './logic';
import { STRINGS } from './strings';

describe('gridkeeper', () => {
  it('names every level', () => {
    for (const s of Object.values(STRINGS)) expect(new Set(s.names).size).toBe(LEVELS.length);
  });
  it.each(LEVELS.map((_, i) => [i + 1]))('shift %i can be run at a profit, but not by leaving it alone', (n) => {
    const idle = create(n - 1);
    while (!result(idle)) run(idle);
    expect(result(idle)!.won).toBe(false);
    const { s } = plan(n - 1, 3500);
    expect(s.turn).toBe(turns(LEVELS[n - 1]!));
    expect(result(s)).toMatchObject({ won: true });
    expect(result(s)!.stars).toBeGreaterThanOrEqual(2);
  }, 30_000);
  it('holds plants to how fast they can change', () => {
    const s = create(0);
    const [lo, hi] = range(s, 'coal');
    expect([lo, hi]).toEqual([20, 60]);
    while (ask(s, 'coal', 1));
    expect(s.set.coal).toBe(60);
    while (ask(s, 'gas', 1));
    expect(s.set.gas).toBe(60);
  });
  it('charges and empties the battery, and fines a shortfall', () => {
    const s = create(3);
    s.need[0] = 10;
    s.set = { coal: 50, gas: 0, hydro: 0 };
    s.wind[0] = s.sun[0] = 0;
    s.store = 0;
    expect(preview(s).stored).toBe(RATE);
    run(s);
    expect(s.store).toBe(36);
    s.need[1] = 200;
    s.wind[1] = s.sun[1] = 0;
    s.set = { coal: 50, gas: 0, hydro: 0 };
    const r = run(s);
    expect(r.stored).toBe(-36);
    expect(r.short).toBe(114);
    expect(r.earned).toBeLessThan(0);
    expect(s.dark).toBe(1);
  });
  it('shuts a broken plant', () => {
    const s = create(4);
    const [, at] = s.lv.fault!;
    while (s.turn < at) run(s);
    expect(range(s, 'coal')).toEqual([0, 0]);
    expect(s.set.coal).toBe(0);
  });
});
