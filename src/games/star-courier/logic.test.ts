import { describe, expect, it } from 'vitest';
import {
  accept, buy, CHARGE_SECONDS, createCourier, createFight, DEADLINE, dock, endFight, flee, GOODS, holdSize, hops, jump, LOAN,
  pay, price, refuel, repair, score, sell, sellPrice, stepFight, SYSTEMS, upgrade, used, type CourierState,
} from './logic';

const fresh = (seed = 1): CourierState => createCourier(seed);

describe('Star Courier', () => {
  it('the map is connected and links go both ways', () => {
    SYSTEMS.forEach((sys, i) => sys.links.forEach((j) => expect(SYSTEMS[j]!.links).toContain(i)));
    for (let i = 0; i < SYSTEMS.length; i++) expect(hops(0, i)).toBeLessThan(Infinity);
  });

  it('starts docked with a loan, fuel and three contracts', () => {
    const s = fresh();
    expect(s.debt).toBe(LOAN);
    expect(s.offers).toHaveLength(3);
    expect(s.offers.every((o) => o.to !== s.at)).toBe(true);
  });

  it('prices follow the economy: farms sell food cheap, tech dear', () => {
    const s = fresh();
    expect(price(s, 0, 'food')).toBeLessThan(price(s, 1, 'food'));
    expect(price(s, 3, 'tech')).toBeLessThan(price(s, 5, 'tech'));
    expect(sellPrice(s, 0, 'ore')).toBeLessThan(price(s, 0, 'ore'));
  });

  it('buying is limited by credits and hold space; selling pays', () => {
    const s = fresh();
    const p = price(s, 0, 'food');
    expect(buy(s, 'food', 999)).toBe(Math.min(holdSize(s), Math.floor(1200 / p)));
    expect(used(s)).toBeLessThanOrEqual(holdSize(s));
    const c = s.credits;
    expect(sell(s, 'food', 3)).toBe(3);
    expect(s.credits).toBe(c + 3 * sellPrice(s, 0, 'food'));
  });

  it('jumping costs fuel and days and only follows links', () => {
    const s = fresh();
    expect(jump(s, 5)).toBeNull();
    const a = jump(s, 1);
    expect(a).not.toBeNull();
    expect(s.at).toBe(1);
    expect(s.fuel).toBe(3);
    expect(s.day).toBe(3);
    s.fuel = 0;
    expect(jump(s, 0)).toBeNull();
    refuel(s);
    expect(s.fuel).toBe(6);
  });

  it('parcels pay on delivery; late ones expire', () => {
    const s = fresh();
    s.offers = [{ id: 50, kind: 'parcel', to: 1, reward: 500, due: 20 }];
    expect(accept(s, 50)).toBe(true);
    expect(used(s)).toBe(2);
    jump(s, 1);
    const c = s.credits;
    expect(dock(s, false).delivered).toBe(500);
    expect(s.credits).toBe(c + 500);
    s.jobs = [{ id: 51, kind: 'parcel', to: 2, reward: 500, due: 1 }];
    jump(s, 0);
    expect(dock(s, false).failed).toBe(1);
    expect(s.jobs).toHaveLength(0);
  });

  it('a bounty system always has the ace waiting, and the bounty pays when it falls', () => {
    const s = fresh();
    s.jobs = [{ id: 60, kind: 'bounty', to: 2, reward: 1500, due: 40 }];
    const a = jump(s, 2)!;
    expect(a.ace).toBe(true);
    expect(a.pirates).toBeGreaterThan(0);
    const c = s.credits;
    expect(dock(s, true).bounty).toBe(1500);
    expect(s.credits).toBe(c + 1500);
  });

  it('upgrades cost credits and raise the ship', () => {
    const s = fresh();
    s.credits = 10000;
    const h = holdSize(s);
    expect(upgrade(s, 'hold')).toBe(true);
    expect(holdSize(s)).toBe(h + 8);
    upgrade(s, 'hold');
    upgrade(s, 'hold');
    expect(upgrade(s, 'hold')).toBe(false);
  });

  it('paying off the loan wins; missing the deadline loses', () => {
    const s = fresh();
    s.credits = LOAN + 100;
    expect(pay(s, LOAN)).toBe(LOAN);
    expect(s.phase).toBe('won');
    expect(score(s)).toBeGreaterThan(5000);
    const t = fresh(2);
    t.day = DEADLINE + 1;
    dock(t, false);
    expect(t.phase).toBe('lost');
    expect(t.lostWhy).toBe('deadline');
  });

  it('in a fight, your guns fire on their own at a pirate ahead and can win', () => {
    const s = fresh();
    s.parts.laser = 3;
    const f = createFight(s, { pirates: 1, ace: false });
    const p = f.foes[0]!;
    p.x = 200;
    p.y = 0;
    p.turn = 0;
    p.speed = 0;
    p.cd = 99;
    f.me.a = 0;
    let shots = 0;
    for (let t = 0; t < 10 && !f.over; t += 1 / 60) {
      p.x = 200;
      p.y = 0;
      shots += stepFight(s, f, 1 / 60, 0, 0).filter((e) => e.t === 'shot' && e.mine).length;
    }
    expect(shots).toBeGreaterThan(0);
    expect(f.over).toBe('won');
    expect(f.loot).toBeGreaterThan(0);
    const c = s.credits;
    endFight(s, f);
    expect(s.credits).toBe(c + f.loot);
  });

  it('shields soak hits before the hull, and losing the hull ends the run', () => {
    const s = fresh();
    const f = createFight(s, { pirates: 1, ace: false });
    f.bolts.push({ x: 0, y: 0, vx: 0, vy: 0, life: 1, dmg: 10, mine: false });
    stepFight(s, f, 1 / 60, null, 0);
    expect(f.me.hp).toBe(f.me.maxHp);
    expect(f.shield).toBeLessThan(f.maxShield);
    f.shield = 0;
    f.me.hp = 5;
    f.bolts.push({ x: f.me.x, y: f.me.y, vx: 0, vy: 0, life: 1, dmg: 50, mine: false });
    stepFight(s, f, 1 / 60, null, 0);
    expect(f.over).toBe('lost');
    endFight(s, f);
    expect(s.phase).toBe('lost');
  });

  it('you can only jump away once the drive has charged; damage carries over and can be repaired', () => {
    const s = fresh();
    const f = createFight(s, { pirates: 2, ace: false });
    expect(flee(f)).toBe(false);
    f.charge = 1;
    expect(flee(f)).toBe(true);
    f.me.hp -= 30;
    endFight(s, f);
    expect(s.hullDmg).toBe(30);
    expect(repair(s)).toBe(true);
    expect(s.hullDmg).toBe(0);
    expect(CHARGE_SECONDS).toBeGreaterThan(5);
  });

  it('a simple trader can make money on a round trip', () => {
    const s = fresh(3);
    // Buy what is cheapest here relative to Kestrel, then sell there.
    const best = GOODS.slice().sort((a, b) => price(s, 1, b) / price(s, 0, b) - price(s, 1, a) / price(s, 0, a))[0]!;
    buy(s, best, 999);
    const before = s.credits + s.cargo[best] * price(s, 0, best);
    jump(s, 1);
    dock(s, false);
    sell(s, best, 999);
    expect(s.credits).toBeGreaterThan(before);
  });
});
