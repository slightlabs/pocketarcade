import { describe, expect, it } from 'vitest';
import { DEFS, GOLD_CAP, LANE, LEVELS, newBattle, newCareer, roster, settle, spawn, step, think, upCost, upgradeUnit, volley, type Battle } from './logic';

const run = (b: Battle, secs: number) => {
  for (let i = 0; i < secs * 30 && b.over === null; i++) step(b, 1 / 30);
};

describe('Stormhold', () => {
  it('gold flows in up to the cap and pays for units on your roster only', () => {
    const c = newCareer(1, 'normal');
    const b = newBattle(c, 0);
    expect(spawn(b, 0, 'knight', 0)).toBe(false); // not unlocked yet
    expect(spawn(b, 0, 'foot', 0)).toBe(true);
    expect(b.sides[0].gold).toBe(6 - DEFS.foot.cost);
    b.units = [];
    run(b, 60);
    expect(b.sides[0].gold).toBeCloseTo(GOLD_CAP, 5);
    expect(roster(0)).toEqual(['foot', 'archer']);
    expect(roster(LEVELS)).toHaveLength(7);
  });

  it('an unopposed unit marches to the far castle and damages it', () => {
    const b = newBattle(newCareer(2, 'normal'), 0);
    b.sides[1].arrow = 0;
    spawn(b, 0, 'foot', 1);
    const hp = b.sides[1].castle;
    run(b, 25);
    expect(b.units[0]!.p).toBeGreaterThan(LANE - 5);
    expect(b.sides[1].castle).toBeLessThan(hp);
  });

  it('spearmen beat knights; knights beat archers', () => {
    const duel = (a: 'spear' | 'knight', z: 'knight' | 'archer') => {
      const b = newBattle(newCareer(3, 'normal'), 20);
      b.sides[0].roster = roster(30);
      b.sides[1].roster = roster(30);
      b.sides[0].level = { ...b.sides[1].level };
      b.sides[0].gold = b.sides[1].gold = 20;
      b.sides[0].arrow = b.sides[1].arrow = 0;
      spawn(b, 0, a, 0);
      spawn(b, 1, z, 0);
      run(b, 30);
      return b.units.map((u) => u.side);
    };
    expect(duel('spear', 'knight')).toEqual([0]);
    expect(duel('knight', 'archer')).toEqual([0]);
  });

  it('a volley hurts every foe in the strike zone and then cools down', () => {
    const b = newBattle(newCareer(4, 'normal'), 0);
    b.sides[1].gold = 20;
    spawn(b, 1, 'foot', 2);
    spawn(b, 1, 'archer', 2);
    for (const u of b.units) u.p = 50;
    b.sides[0].volleyCd = 0;
    expect(volley(b, 0, 2, 50)).toBe(true);
    for (const u of b.units) expect(u.hp).toBeLessThan(u.max);
    expect(volley(b, 0, 2, 50)).toBe(false);
  });

  it('breaking the enemy castle wins, pays coins and unlocks the next battle; upgrades cost coins', () => {
    const c = newCareer(5, 'normal');
    const b = newBattle(c, 0);
    b.sides[1].castle = 1;
    b.sides[1].arrow = 0;
    spawn(b, 0, 'foot', 0);
    run(b, 40);
    expect(b.over).toBe(0);
    const r = settle(c, b);
    expect(r.stars).toBe(3);
    expect(c.unlocked).toBe(1);
    expect(c.coins).toBe(r.coins);
    c.coins = 1000;
    expect(upgradeUnit(c, 'foot')).toBe(true);
    expect(c.coins).toBe(1000 - upCost(1));
    const b2 = newBattle(c, 1);
    b2.sides[0].gold = 20;
    spawn(b2, 0, 'foot', 0);
    expect(b2.units[0]!.max).toBeGreaterThan(DEFS.foot.hp);
  });

  it('the enemy commander spends its gold and a whole battle ends', () => {
    const c = newCareer(6, 'normal');
    const b = newBattle(c, 3);
    const mine = { want: null, lane: 1, think: 1 };
    for (let i = 0; i < 30 * 900 && b.over === null; i++) {
      think(b, 0, mine, 1 / 30, 0.8);
      think(b, 1, b.ai, 1 / 30, 0.8);
      step(b, 1 / 30);
    }
    expect(b.over).not.toBeNull();
    expect(b.kills[0] + b.kills[1]).toBeGreaterThan(5);
  });
});
