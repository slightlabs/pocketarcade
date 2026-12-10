import { describe, expect, it } from 'vitest';
import { buy, choose, damage, eff, EVOLVE, gainXp, healAll, makeMon, MOVES, movesAt, mustSwap, newCareer, PRICES, REGION_LIST, SPECIES, stats, swapBox, TEAM, turn, wardenBattle, wildBattle, xpNext } from './logic';

describe('Wildbond', () => {
  it('elements: flame beats leaf, tide beats flame, leaf beats tide; plain moves are neutral', () => {
    expect(eff(0, 2)).toBe(2);
    expect(eff(1, 0)).toBe(2);
    expect(eff(2, 1)).toBe(2);
    expect(eff(0, 1)).toBe(0.5);
    expect(eff(6, 3)).toBe(1);
    const atk = makeMon(0, 10);
    const leaf = makeMon(6, 10);
    const tide = makeMon(3, 10);
    const b = wildBattle(newCareer(1, 'normal'), 0);
    const zero = { atk: 0, def: 0, spd: 0 };
    expect(damage(b, atk, zero, leaf, zero, MOVES[6]!).amt).toBeGreaterThan(damage(b, atk, zero, tide, zero, MOVES[6]!).amt * 2.5);
  });

  it('creatures learn moves as they level, keep four, and evolve at level 14 with higher stats', () => {
    expect(movesAt(0, 1)).toEqual([0, 5]);
    expect(movesAt(0, 30)).toHaveLength(4);
    const m = makeMon(0, EVOLVE - 1);
    const before = stats(m).atk;
    const r = gainXp(m, xpNext(EVOLVE - 1));
    expect(r).toEqual({ levels: 1, evolvedNow: true });
    expect(stats(m).atk).toBeGreaterThan(before * 1.3);
  });

  it('a wild battle can be won with attacks and pays coins and experience', () => {
    const c = newCareer(2, 'normal');
    choose(c, 0);
    c.team[0] = makeMon(0, 12);
    const b = wildBattle(c, 0);
    const coins = c.coins;
    for (let k = 0; k < 50 && !b.over; k++) turn(b, c, { t: 'move', slot: movesAt(0, 12).length - 2 });
    expect(b.over).toBe('won');
    expect(c.coins).toBeGreaterThan(coins);
    expect(c.team[0]!.xp + c.team[0]!.lvl).toBeGreaterThan(12);
  });

  it('lanterns can catch a weakened wild creature into the team or the box', () => {
    let caught = 0;
    for (let seed = 1; seed <= 20; seed++) {
      const c = newCareer(seed, 'normal');
      choose(c, 3);
      c.bag.great = 5;
      const b = wildBattle(c, 0);
      b.foes[0]!.hp = 1;
      for (let k = 0; k < 5 && !b.over; k++) turn(b, c, { t: 'throw', great: true });
      if (b.over === 'caught') {
        caught++;
        expect(c.team).toHaveLength(2);
        expect(c.caught[b.foes[0]!.sp]).toBe(true);
      }
    }
    expect(caught).toBeGreaterThan(15);
  });

  it('a fainted creature must be replaced; losing every creature ends at camp with a full heal', () => {
    const c = newCareer(3, 'normal');
    choose(c, 6);
    c.team.push(makeMon(12, 3));
    const b = wardenBattle(c, 7);
    let swaps = 0;
    for (let k = 0; k < 60 && !b.over; k++) {
      if (mustSwap(b, c)) {
        turn(b, c, { t: 'swap', idx: c.team.findIndex((m) => m.hp > 0) });
        swaps++;
      } else turn(b, c, { t: 'move', slot: 0 });
    }
    expect(b.over).toBe('lost');
    expect(swaps).toBe(1);
    expect(c.team.every((m) => m.hp === stats(m).hp)).toBe(true);
  });

  it('beating a Warden earns its badge; camp heals, shops and swaps with the box', () => {
    const c = newCareer(4, 'normal');
    choose(c, 0);
    c.team = [makeMon(0, 40), makeMon(3, 40)];
    const b = wardenBattle(c, 0);
    expect(b.foes).toHaveLength(REGION_LIST[0]!.warden.length);
    for (let k = 0; k < 80 && !b.over; k++) {
      if (mustSwap(b, c)) turn(b, c, { t: 'swap', idx: c.team.findIndex((m) => m.hp > 0) });
      else turn(b, c, { t: 'move', slot: 2 });
    }
    expect(b.over).toBe('won');
    expect(c.badges).toBe(1);
    c.team[0]!.hp = 1;
    healAll(c);
    expect(c.team[0]!.hp).toBe(stats(c.team[0]!).hp);
    const coins = c.coins;
    expect(buy(c, 'tonic')).toBe(true);
    expect(c.coins).toBe(coins - PRICES.tonic);
    c.box.push(makeMon(SPECIES.length - 1, 5));
    expect(swapBox(c, 0, 0)).toBe(true);
    expect(c.team[0]!.sp).toBe(SPECIES.length - 1);
    expect(c.team.length).toBeLessThanOrEqual(TEAM);
  });
});
