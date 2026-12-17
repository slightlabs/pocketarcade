import { describe, expect, it } from 'vitest';
import { build, count, create, endTurn, income, learn, LEVELS, manage, odds, reach, result, sail, STUDY, TRUCE } from './logic';
import { STRINGS } from './strings';

describe('archipelago', () => {
  it('names every level', () => {
    for (const s of Object.values(STRINGS)) expect(new Set(s.names).size).toBe(LEVELS.length);
  });
  it.each(LEVELS.map((lv, i) => [i + 1, lv] as const))('sea %i can be ruled, but not by waiting', (n, lv) => {
    const idle = create(n - 1);
    expect(idle.isles).toHaveLength(lv.islands);
    while (!result(idle)) endTurn(idle);
    expect(result(idle)!.won).toBe(false);
    let won = 0;
    for (let k = 1; k <= 10; k++) {
      const s = create(n - 1, k);
      while (!result(s)) {
        manage(s, 0);
        endTurn(s);
        for (const o of s.isles) expect(o.ships >= 0 && o.ready <= o.ships && o.built.length <= o.slots).toBe(true);
      }
      won += result(s)!.won ? 1 : 0;
    }
    expect(won).toBeGreaterThanOrEqual(3);
  }, 60_000);
  const pair = () => {
    const s = create(0);
    const from = s.isles.findIndex((o) => o.owner === 0);
    const to = s.isles.findIndex((_, i) => reach(s, from, i));
    return { s, from, to, a: s.isles[from]!, d: s.isles[to]! };
  };
  it('takes an island only with more strength, and pays for it in ships', () => {
    const { s, from, to, a, d } = pair();
    Object.assign(a, { ships: 6, ready: 6 });
    d.ships = 3;
    expect(sail(s, from, to, 3)).toBe(true);
    expect(d.owner).toBe(-1);
    d.ships = 2;
    expect(sail(s, from, to, 3)).toBe(true);
    expect(d).toMatchObject({ owner: 0, ships: 1, ready: 0 });
    expect(sail(s, from, to, 1)).toBe(false);
  });
  it('makes forts count', () => {
    const { s, from, to, d } = pair();
    d.ships = 4;
    const bare = odds(s, from, to, 4).defend;
    d.built = ['fort'];
    expect(odds(s, from, to, 4).defend).toBeGreaterThan(bare);
  });
  it('limits building to the money, the room and the yard', () => {
    const { s, from, to, d } = pair();
    s.sides[0]!.gold = 100;
    d.owner = 0;
    d.slots = 1;
    expect(build(s, to, 'ship')).toBe(false);
    const was = income(s, 0);
    expect(build(s, to, 'port')).toBe(true);
    expect(income(s, 0)).toBeGreaterThanOrEqual(was + 2);
    expect(build(s, to, 'fort')).toBe(false);
    expect([1, 2, 3, 4].map(() => build(s, from, 'ship'))).toEqual([true, true, true, false]);
  });
  it('keeps the peace at first, and science reaches further', () => {
    const s = create(1);
    const from = s.isles.findIndex((o) => o.owner === 0);
    const foe = s.isles.findIndex((o) => o.owner === 1);
    s.isles[foe]!.x = s.isles[from]!.x + 50;
    s.isles[foe]!.y = s.isles[from]!.y;
    expect(sail(s, from, foe, 1)).toBe(false);
    s.turn = TRUCE;
    expect(sail(s, from, foe, 1)).toBe(true);
    s.isles[foe]!.x = s.isles[from]!.x + 150;
    expect(reach(s, from, foe)).toBe(false);
    s.sides[0]!.science = STUDY[0]!;
    expect(learn(s, 0, 'sails')).toBe(true);
    expect(learn(s, 0, 'guns')).toBe(false);
    expect(reach(s, from, foe)).toBe(true);
    expect(count(s, 0)).toBe(1);
  });
});
