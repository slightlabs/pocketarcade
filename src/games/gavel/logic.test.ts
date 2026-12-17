import { describe, expect, it } from 'vitest';
import { asking, bid, create, gain, hopes, LEVELS, next, result, rival, seal, STEP, total, WORTH, type State } from './logic';
import { STRINGS } from './strings';

function play(level: number, seed: number, share: number): State {
  const s = create(level, seed);
  for (let k = 0; !s.over; k++) {
    expect(k).toBeLessThan(5000);
    const cap = Math.floor(Math.min(s.players[0]!.money, hopes(s, 0) * share));
    if (s.sold) next(s);
    else if (s.lots[s.at]!.sealed) seal(s, cap);
    else if (s.turn) rival(s);
    else bid(s, asking(s) <= cap ? asking(s) : 0);
    for (const p of s.players) expect(p.money).toBeGreaterThanOrEqual(0);
  }
  return s;
}
const wins = (level: number, share: number) => Array.from({ length: 30 }, (_, k) => result(play(level, k + 1, share))!.won).filter(Boolean).length;

describe('gavel', () => {
  it('names every level', () => {
    for (const s of Object.values(STRINGS)) expect(new Set(s.names).size).toBe(LEVELS.length);
  });
  it.each(LEVELS.map((_, i) => [i + 1]))('room %i rewards fair prices, not low ones', (n) => {
    const fair = wins(n - 1, 0.8);
    expect(fair).toBeGreaterThanOrEqual(9);
    expect(wins(n - 1, 0.4)).toBeLessThan(fair / 2);
  });
  it('sells every lot once, for what was paid', () => {
    const s = play(4, 3, 0.8);
    const sold = s.players.reduce((a, p) => a + p.have.reduce((x, y) => x + y, 0), 0);
    expect(sold).toBeLessThanOrEqual(s.lots.length);
    expect(sold).toBeGreaterThan(s.lots.length / 2);
  });
  it('makes each piece of a set worth more than the last', () => {
    for (let n = 2; n < 6; n++) expect(WORTH[n + 1]! - WORTH[n]!).toBeGreaterThan(WORTH[n]! - WORTH[n - 1]!);
    const s = create(0, 1);
    const kind = s.lots[0]!.kind;
    const one = gain(s, 0);
    s.players[0]!.have[kind] = 2;
    expect(gain(s, 0)).toBeGreaterThan(one);
  });
  it('takes turns, refuses low bids as passes and charges the winner', () => {
    const s = create(0, 2);
    s.turn = 0;
    s.players[1]!.out = true;
    expect(bid(s, 999)).toBe(false);
    const before = total(s.players[0]!);
    const worth = gain(s, 0);
    expect(bid(s, STEP)).toBe(true);
    expect(s.sold).toMatchObject({ who: 0, price: STEP });
    expect(total(s.players[0]!)).toBe(before - STEP + worth);
  });
  it('gives a sealed lot to the highest bid', () => {
    const s = create(9, 1);
    expect(bid(s, 10)).toBe(false);
    expect(seal(s, 9999)).toBe(false);
    expect(seal(s, 60)).toBe(true);
    expect(s.sold!.who).toBe(0);
    expect(s.sold!.price).toBe(60);
  });
});
