import { describe, expect, it } from 'vitest';
import { accept, buy, buyCost, create, DAYS, fuelFor, GOODS, jump, N_SYS, nearest, netWorth, price, rankOf, refuel, resolve, sell, stranded, tow, upCost, upgrade, used, wait, type State } from './logic';

const fresh = (seed = 3): State => create(seed, 'normal');

describe('Farhaul', () => {
  it('ten systems, one capital where you start, every economy present', () => {
    const st = fresh();
    expect(st.systems).toHaveLength(N_SYS);
    expect(st.systems[st.at]!.econ).toBe(5);
    expect(new Set(st.systems.map((s) => s.econ)).size).toBe(6);
    expect(st.seen[st.at]).not.toBeNull();
  });

  it('goods are cheap where they are made and dear where they are wanted', () => {
    const st = fresh();
    const farm = st.systems.findIndex((s) => s.econ === 0);
    const mine = st.systems.findIndex((s) => s.econ === 2);
    expect(price(st, farm, 0)).toBeLessThan(price(st, mine, 0));
    expect(price(st, mine, 2)).toBeLessThan(price(st, farm, 2));
  });

  it('buying fills the hold, costs more per unit in bulk, and moves the price', () => {
    const st = fresh();
    st.credits = 100000;
    const p0 = price(st, st.at, 3);
    expect(buyCost(st, 3, 10)).toBeGreaterThan(p0 * 10);
    expect(buy(st, 3, 999)).toBe(st.ship.cargo);
    expect(used(st)).toBe(st.ship.cargo);
    expect(price(st, st.at, 3)).toBeGreaterThan(p0);
    expect(buy(st, 0, 5)).toBe(0); // hold is full
    const before = st.credits;
    expect(sell(st, 3, 999)).toBe(st.ship.cargo);
    expect(st.credits).toBeGreaterThan(before);
    expect(used(st)).toBe(0);
  });

  it('jumping burns fuel and days; you cannot jump without fuel', () => {
    const st = fresh();
    const to = nearest(st);
    const f = fuelFor(st, st.at, to);
    const day = st.day;
    const r = jump(st, to);
    expect(r.ok).toBe(true);
    if (st.enc) resolve(st, st.enc.kind === 'salvage' ? 'take' : 'pay');
    expect(st.at).toBe(to);
    expect(st.fuel).toBe(12 - f);
    expect(st.day).toBeGreaterThan(day);
    st.fuel = 0;
    const r2 = jump(st, (to + 1) % N_SYS === to ? 0 : (to + 1) % N_SYS);
    expect(r2.ok).toBe(false);
    st.credits = 0;
    expect(stranded(st)).toBe(true);
    const at = st.at;
    tow(st);
    expect(st.at).not.toBe(at);
  });

  it('pirates: paying costs credits; losing a fight costs cargo and hull', () => {
    const st = fresh();
    st.credits = 5000;
    st.enc = { kind: 'pirate', demand: 400, good: 0, qty: 0 };
    st.dest = 1;
    resolve(st, 'pay');
    expect(st.credits).toBe(4600);
    expect(st.at).toBe(1);
    // Force a loss by retrying until one happens.
    let lost = false;
    for (let k = 0; k < 40 && !lost; k++) {
      st.hold[2] = 10;
      st.paid[2] = 500;
      st.ship.hull = 100;
      st.enc = { kind: 'pirate', demand: 400, good: 0, qty: 0 };
      st.dest = 1;
      const { out } = resolve(st, 'fight');
      if (!out.win) {
        lost = true;
        expect(out.cargoLost).toBeGreaterThan(0);
        expect(st.ship.hull).toBeLessThan(100);
      }
    }
    expect(lost).toBe(true);
  });

  it('the capital patrol confiscates relics', () => {
    const st = fresh();
    st.hold[7] = 3;
    st.paid[7] = 2700;
    st.credits = 5000;
    st.enc = { kind: 'patrol', demand: 360, good: 7, qty: 3 };
    st.dest = st.at;
    resolve(st, 'pay');
    expect(st.hold[7]).toBe(0);
    expect(st.credits).toBe(4640);
  });

  it('contracts pay on delivery; upgrades need a shipyard and count towards net worth', () => {
    const st = fresh();
    expect(accept(st, 0)).toBe(true);
    const k = st.contracts[0]!;
    st.hold[k.good] = k.qty;
    st.paid[k.good] = 0;
    st.enc = { kind: 'salvage', demand: 0, good: 0, qty: 0 };
    st.dest = k.to;
    const credits = st.credits;
    const { ev } = resolve(st, 'leave');
    expect(ev.some((e) => e.t === 'deliver')).toBe(true);
    expect(st.credits).toBe(credits + k.pay);
    const yard = st.systems.findIndex((s) => s.yard);
    st.at = yard;
    st.credits = 10000;
    const w = netWorth(st);
    const cost = upCost('cargo', 20);
    expect(upgrade(st, 'cargo')).toBe(true);
    expect(st.ship.cargo).toBe(40);
    expect(netWorth(st)).toBe(w - cost + Math.round(cost * 0.5));
    st.at = st.systems.findIndex((s) => !s.yard);
    expect(upgrade(st, 'cargo')).toBe(false);
  });

  it('the career ends after the last day; ranks climb with net worth', () => {
    const st = fresh();
    st.fuel = 0;
    refuel(st);
    expect(st.fuel).toBe(12);
    while (!st.done) wait(st);
    expect(st.day).toBeGreaterThan(DAYS);
    expect(rankOf(0)).toBe(0);
    expect(rankOf(50000)).toBe(3);
    expect(rankOf(1e9)).toBe(5);
    expect(GOODS).toBe(8);
  });
});
