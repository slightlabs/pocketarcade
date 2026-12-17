import { describe, expect, it } from 'vitest';
import { PLANS, REEFS } from './reefs';
import { STRINGS } from './strings';
import {
  ALL, alive, buy, canBuy, coralOf, eatenBy, goalMet, health, newProgress, newState, nextDay, PEST, SETTLE, settledNow, SPECIES, starsFor, TOOLS, unlocked, applyTool, weedOf,
  type Reef, type State, type Tool,
} from './logic';

function follow(i: number): State {
  const st = newState(REEFS[i]!, i + 1);
  const plan = PLANS[i]!.split(' ').map((x) => x.split(':') as [string, string]);
  while (!st.done) {
    for (const [d, what] of plan) if (Number(d) === st.day) {
      const ok = TOOLS.includes(what as Tool) ? applyTool(st, what as Tool) : buy(st, what);
      expect(ok, `reef ${i + 1}, day ${d}: ${what}`).toBe(true);
    }
    nextDay(st);
  }
  return st;
}
const quiet = (more: Partial<Reef> = {}): Reef => ({ days: 1000, shells: 1000, start: {}, shop: SPECIES.map((x) => x.id), events: [], goals: [], ...more });
const days = (st: State, n: number) => {
  for (let k = 0; k < n; k++) nextDay(st);
  return st;
};

describe('reefkeeper reefs', () => {
  it('has twelve reefs, with names and a plan for each', () => {
    expect(REEFS).toHaveLength(12);
    expect(PLANS).toHaveLength(12);
    for (const s of Object.values(STRINGS)) expect(new Set(s.reefs).size).toBe(12);
  });
  it.each(REEFS.map((_, i) => [i + 1]))('reef %i can be won with three stars, but not by waiting', (n) => {
    const st = follow(n - 1);
    expect(st.done).toBe('won');
    expect(starsFor(health(st))).toBe(3);
    expect(st.history).toHaveLength(REEFS[n - 1]!.days + 1);
    const idle = newState(REEFS[n - 1]!);
    while (!idle.done) nextDay(idle);
    expect(idle.done).toBe('lost');
  });
  it('offers no more than fits on a list, and only real species', () => {
    const ids = SPECIES.map((x) => x.id);
    for (const r of REEFS) {
      for (const id of [...r.shop, ...Object.keys(r.start)]) expect(ids).toContain(id);
      for (const kinds of [['coral', 'weed', 'drift'], ['grazer'], ['hunter']]) expect(r.shop.filter((id) => kinds.includes(SPECIES.find((x) => x.id === id)!.kind)).length).toBeLessThanOrEqual(10);
      for (const e of r.events) expect(e.day).toBeLessThan(r.days);
      for (const g of r.goals) if (g.kind === 'alive') expect(r.shop).toContain(g.id);
    }
  });
});

describe('reefkeeper species', () => {
  it('has thirty, named in both languages, and all can be met', () => {
    expect(SPECIES).toHaveLength(30);
    for (const s of Object.values(STRINGS)) for (const x of ALL) expect(s.names[x.id], x.id).toBeTruthy();
    const met = new Set(REEFS.flatMap((r) => [...r.shop, ...Object.keys(r.start)]));
    expect(SPECIES.filter((x) => !met.has(x.id)).map((x) => x.id)).toEqual([]);
    for (const x of SPECIES) for (const f of x.eats) expect(ALL.some((y) => y.id === f), `${x.id} eats ${f}`).toBe(true);
  });
  it.each(SPECIES.map((x) => [x.id]))('%s lives long enough to log when it has food', (id) => {
    const x = SPECIES.find((y) => y.id === id)!;
    const food: Record<string, number> = { staghorn: 25, table: 10, turf: 10, seagrass: 6, kelp: 6, plankton: 30 };
    for (const f of x.eats) food[f] = Math.max(food[f] ?? 0, 8);
    const st = newState(quiet({ start: food }));
    st.pop[id] = Math.max(st.pop[id] ?? 0, x.batch);
    days(st, 8);
    expect(settledNow(st)).toContain(id);
  });
  it('hunters starve without prey', () => {
    const st = newState(quiet({ start: { staghorn: 30, reefshark: 6 } }));
    days(st, 60);
    expect(alive(st, 'reefshark')).toBe(false);
  });
});

describe('reefkeeper rules', () => {
  it('grazers hold back weed and let coral grow', () => {
    const a = days(newState(quiet({ start: { staghorn: 10, turf: 30 } })), 40);
    const b = days(newState(quiet({ start: { staghorn: 10, turf: 30, tang: 6, parrotfish: 5 } })), 40);
    expect(weedOf(b)).toBeLessThan(weedOf(a));
    expect(coralOf(b)).toBeGreaterThan(coralOf(a) * 2);
  });
  it('a breakwater softens a storm, and shade softens a heatwave', () => {
    const after = (kind: 'storm' | 'heat', tool?: Tool) => {
      const st = newState(quiet({ start: { staghorn: 40 }, events: [{ kind, day: 1, len: 6, power: 1 }] }));
      if (tool) applyTool(st, tool);
      return coralOf(days(st, 6));
    };
    expect(after('storm', 'wall')).toBeGreaterThan(after('storm') + 5);
    expect(after('heat', 'shade')).toBeGreaterThan(after('heat') + 3);
  });
  it('starfish eat coral until something is done', () => {
    const go = (dive: boolean) => {
      const st = newState(quiet({ start: { table: 40 }, events: [{ kind: 'pest', day: 1, len: 1, power: 1 }] }));
      days(st, 1);
      expect(alive(st, PEST.id)).toBe(true);
      if (dive) applyTool(st, 'dive');
      return coralOf(days(st, 25));
    };
    expect(go(true)).toBeGreaterThan(go(false));
  });
  it('a species only counts for a goal once it has settled', () => {
    const st = newState(quiet({ start: { staghorn: 20, turf: 15 }, goals: [{ kind: 'alive', id: 'tang', n: 2 }] }));
    buy(st, 'tang');
    expect(goalMet(st, st.reef.goals[0]!)).toBe(false);
    days(st, SETTLE);
    expect(goalMet(st, st.reef.goals[0]!)).toBe(true);
  });
  it('shopping costs shells and needs room', () => {
    const st = newState(quiet({ shells: 25, start: { turf: 97 } }));
    expect(canBuy(st, 'staghorn')).toBe(false);
    expect(buy(st, 'tang')).toBe(true);
    expect(st.shells).toBe(5);
    expect(buy(st, 'tang')).toBe(false);
    const r = newState(REEFS[0]!);
    expect(buy(r, 'hammerhead')).toBe(false);
  });
  it('never goes wrong, whatever is thrown in', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const st = newState(quiet({ shells: 1e6, start: { staghorn: 10, turf: 10 }, events: REEFS[11]!.events }), seed);
      for (let d = 0; d < 150; d++) {
        if (st.rng() < 0.6) buy(st, SPECIES[Math.floor(st.rng() * 30)]!.id);
        nextDay(st);
        for (const [id, n] of Object.entries(st.pop)) expect(Number.isFinite(n) && n > 0 && n <= 100, `${id} ${n}`).toBe(true);
        expect(coralOf(st) + weedOf(st)).toBeLessThan(112);
        const h = health(st);
        expect(h >= 0 && h <= 100).toBe(true);
      }
    }
  });
  it('knows who eats whom, and opens reefs in order', () => {
    expect(eatenBy('tang')).toContain('grouper');
    const p = newProgress();
    expect([0, 1].map((i) => unlocked(p, i))).toEqual([true, false]);
    p.stars[0] = 1;
    expect(unlocked(p, 1)).toBe(true);
  });
});
