import { describe, expect, it } from 'vitest';
import { autoplay, band, charge, create, endTurn, far, LEVELS, moves, ping, sail } from './logic';
import { STRINGS } from './strings';

describe('deep signal', () => {
  it('names every level', () => {
    for (const s of Object.values(STRINGS)) expect(new Set(s.names).size).toBe(LEVELS.length);
  });
  it.each(LEVELS.map((_, i) => [i + 1]))('level %i: the marked squares never lie, and clear thinking wins', (n) => {
    let won = 0;
    for (let seed = 1; seed <= 30; seed++) {
      const s = create(n - 1, seed);
      while (s.winner === null) {
        autoplay(s);
        for (const u of s.subs) if (u.hp > 0) expect(u.maybe.has(u.at)).toBe(true);
        for (const e of endTurn(s)) if (e.kind === 'fire') expect(s.lv.fire).toBeGreaterThan(0);
        for (const u of s.subs) if (u.hp > 0) expect(s.land[u.at]).toBe(0);
      }
      won += s.winner ? 1 : 0;
    }
    expect(won).toBeGreaterThanOrEqual(22);
  });
  it('loses if nobody looks', () => {
    for (let i = 0; i < LEVELS.length; i++) {
      const s = create(i, 5);
      while (s.winner === null) endTurn(s);
      expect(s.winner).toBe(false);
    }
  });
  it('hears near, far and nothing, and crosses off what cannot be', () => {
    expect([1, 2, 3, 4, 5].map(band)).toEqual([1, 1, 2, 2, 3]);
    const s = create(0, 1);
    const u = s.subs[0]!;
    u.at = s.ships[0]!.at - 27;
    const e = ping(s, 0)!;
    expect(e.kind === 'ping' && e.heard).toEqual([2]);
    expect([...u.maybe].every((c) => band(far(c, s.ships[0]!.at)) === 2)).toBe(true);
    expect(ping(s, 0)).toBe(null);
  });
  it('charges only next to the ship, hardest on the spot', () => {
    const s = create(5, 1);
    const x = s.ships[0]!;
    const u = s.subs[0]!;
    u.at = x.at - 10;
    u.maybe.add(u.at);
    expect(charge(s, 0, x.at - 18)).toBe(null);
    charge(s, 0, u.at);
    expect(u.hp).toBe(1);
    expect([...u.maybe]).toEqual([u.at]);
    u.maybe = new Set([u.at]);
    s.ships[1]!.at = u.at + 2;
    charge(s, 1, u.at + 1);
    expect(s.winner).toBe(true);
  });
  it('sails round islands and other ships', () => {
    const s = create(1, 2);
    for (const c of moves(s, 0)) expect(s.land[c]).toBe(0);
    expect(sail(s, 0, s.ships[1]!.at)).toBe(false);
  });
});
