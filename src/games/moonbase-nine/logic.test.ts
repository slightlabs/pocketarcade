import { describe, expect, it } from 'vitest';
import { beds, BOULDER, build, COST, count, create, ICE, KINDS, LEVELS, nextDay, PLAIN, plan, result, RIDGE, scrap, toggle, VEIN } from './logic';
import { STRINGS } from './strings';

const free = (s: ReturnType<typeof create>, ground: number) => s.cells.findIndex((c) => c.ground === ground && !c.kind);

describe('moonbase nine', () => {
  it('names every level', () => {
    for (const s of Object.values(STRINGS)) expect(new Set(s.names).size).toBe(LEVELS.length);
  });
  it.each(LEVELS.map((_, i) => [i + 1]))('mission %i can be done, but not by waiting', (n) => {
    const idle = create(n - 1);
    while (!result(idle)) nextDay(idle);
    expect(result(idle)!.won).toBe(false);
    const best = [1, 2, 3].map((k) => result(plan(n - 1, 1500, k).s)!).sort((a, b) => b.stars - a.stars)[0]!;
    expect(best.won).toBe(true);
    expect(best.stars).toBeGreaterThanOrEqual(2);
  }, 60_000);
  it('pays more on the right ground', () => {
    const s = create(0);
    s.crew = 20;
    s.ore = 99;
    build(s, free(s, RIDGE), 'solar');
    const before = count(s);
    s.built = false;
    build(s, free(s, VEIN), 'mine');
    expect(count(s).ore - before.ore).toBe(3);
    s.built = false;
    build(s, free(s, ICE), 'drill');
    expect(count(s).ice - before.ice).toBe(3);
  });
  it('allows one building a day, never on boulders, and only with the ore', () => {
    const s = create(2);
    expect(build(s, free(s, BOULDER), 'store')).toBe(false);
    expect(build(s, free(s, PLAIN), 'store')).toBe(true);
    expect(build(s, free(s, PLAIN), 'store')).toBe(false);
    nextDay(s);
    s.ore = COST.lab - 1;
    expect(build(s, free(s, PLAIN), 'lab')).toBe(false);
    expect(KINDS).toHaveLength(7);
  });
  it('keeps homes and farms running first when power is short', () => {
    const s = create(2);
    s.cells.forEach((c) => (c.kind = null));
    s.cells[free(s, PLAIN)]!.kind = 'solar';
    for (const k of ['lab', 'farm', 'dome'] as const) s.cells[free(s, PLAIN)]!.kind = k;
    count(s);
    const on = (k: string) => s.cells.find((c) => c.kind === k)!.on;
    expect([on('dome'), on('farm'), on('lab')]).toEqual([true, true, false]);
    toggle(s, s.cells.findIndex((c) => c.kind === 'farm'));
    expect([on('dome'), on('farm'), on('lab')]).toEqual([true, false, true]);
    expect(beds(s)).toBe(5);
    const ore = s.ore;
    scrap(s, s.cells.findIndex((c) => c.kind === 'lab'));
    expect(s.ore).toBe(ore + 6);
  });
  it('shows where a meteor lands, then lands it there', () => {
    const s = create(5);
    while (s.day < 6) {
      s.food = 50;
      nextDay(s);
    }
    const t = s.target;
    expect(t).toBeGreaterThanOrEqual(0);
    s.cells[t]!.kind = 'store';
    nextDay(s);
    expect(s.cells[t]!.kind).toBeNull();
    expect(s.news).toContain('hit');
  });
});
