import { describe, expect, it } from 'vitest';
import { attack, canAttack, create, endTurn, held, LEVELS, MAX, ODDS, realm, think } from './logic';
import { STRINGS } from './strings';

describe('dice legion', () => {
  it('names every level', () => {
    for (const s of Object.values(STRINGS)) expect(new Set(s.names).size).toBe(LEVELS.length);
  });
  it('knows the odds', () => {
    expect(ODDS[1]![1]).toBeCloseTo(15 / 36);
    expect(ODDS[2]![1]).toBeCloseTo(181 / 216);
    expect(ODDS[8]![1]).toBeGreaterThan(0.999);
    for (let a = 1; a < MAX; a++) expect(ODDS[a + 1]![4]!).toBeGreaterThan(ODDS[a]![4]!);
  });
  it.each(LEVELS.map((_, i) => [i + 1]))('level %i makes a joined-up map and can be won', (n) => {
    let won = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const s = create(n - 1, seed);
      expect(s.near.every((x) => x.length > 0)).toBe(true);
      const seen = new Set([0]);
      for (const r of seen) for (const t of s.near[r]!) seen.add(t);
      expect(seen.size).toBe(s.owner.length);
      while (s.winner === null) {
        const a = think(s, s.turn ? s.lv.nerve : 0.5);
        if (a) expect(attack(s, ...a)).toBe(true);
        else endTurn(s);
        expect(s.dice.every((d) => d >= 1 && d <= MAX)).toBe(true);
      }
      won += s.winner === 0 ? 1 : 0;
    }
    expect(won).toBeGreaterThanOrEqual(4);
  });
  it('moves the dice in on a win and leaves one behind either way', () => {
    const s = create(0, 1);
    const from = s.owner.findIndex((o, r) => o === 0 && s.near[r]!.some((t) => s.owner[t] === 1));
    const to = s.near[from]!.find((t) => s.owner[t] === 1)!;
    s.dice[from] = 8;
    s.dice[to] = 1;
    expect(attack(s, from, to)).toBe(true);
    expect([s.owner[to], s.dice[to], s.dice[from]]).toEqual([0, 7, 1]);
    expect(canAttack(s, from, to)).toBe(false);
  });
  it('pays for joined-up land, a third of it at the rally', () => {
    const s = create(3, 2);
    const pay = realm(s, 0);
    s.rally = s.owner.indexOf(0);
    s.dice[s.rally] = 1;
    endTurn(s);
    expect(s.dice[s.rally]!).toBeGreaterThanOrEqual(1 + Math.ceil(pay / 3));
    expect(held(s, 0)).toBeGreaterThan(0);
  });
  it('runs out of attacks', () => {
    const s = create(0, 1);
    s.orders = 0;
    expect(think(s, 0)).toBe(null);
  });
});
