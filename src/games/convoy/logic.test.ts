import { describe, expect, it } from 'vitest';
import { advise, C, create, endTurn, HULL, isFoe, LEVELS, reach, result, sail, strike, volley, type Kind, type State } from './logic';
import { STRINGS } from './strings';

const sea = (...list: [Kind, number, number][]): State => {
  const s = create(0);
  s.rocks.fill(false);
  s.coming = [];
  s.ships = list.map(([kind, x, y], i) => ({ id: i + 1, kind, at: y * C + x, hull: HULL[kind], dir: -1, moved: false, acted: false }));
  return s;
};

describe('convoy', () => {
  it('names every level', () => {
    for (const s of Object.values(STRINGS)) expect(new Set(s.names).size).toBe(LEVELS.length);
  });
  it.each(LEVELS.map((_, i) => [i + 1]))('crossing %i needs its escorts and can be won', (n) => {
    let won = 0;
    for (let k = 1; k <= 5; k++) {
      const idle = create(n - 1, k);
      for (let t = 0; !result(idle); t++) {
        expect(t).toBeLessThan(60);
        endTurn(idle);
      }
      expect(result(idle)!.won).toBe(false);
      const s = create(n - 1, k);
      for (let t = 0; !result(s) && t < 60; t++) {
        for (const [id, to, dir] of advise(s)) {
          sail(s, id, to);
          if (dir >= 0) strike(s, id, dir);
        }
        endTurn(s);
        expect(new Set(s.ships.map((o) => o.at)).size).toBe(s.ships.length);
        expect(s.ships.some((o) => s.rocks[o.at])).toBe(false);
      }
      won += result(s)?.won ? 1 : 0;
    }
    expect(won).toBeGreaterThanOrEqual(3);
  }, 60_000);
  it('shoots the first ship in line and pushes it; a cruiser hits harder next door', () => {
    const s = sea(['gun', 0, 4], ['raider', 3, 4], ['cruiser', 5, 5], ['cargo', 6, 8]);
    expect(strike(s, 1, 0)).toBe(false);
    expect(strike(s, 1, 1)).toBe(true);
    expect(s.ships[1]).toMatchObject({ at: 4 * C + 4, hull: 1 });
    expect(strike(s, 1, 1)).toBe(false);
    expect(sail(s, 3, 4 * C + 5)).toBe(true);
    expect(strike(s, 3, 3)).toBe(true);
    expect(s.ships.some((o) => isFoe(o.kind))).toBe(false);
  });
  it('hurts ships pushed into rocks or each other, and tugs do no harm by themselves', () => {
    const s = sea(['tug', 1, 4], ['cargo', 2, 4], ['tug', 4, 6], ['raider', 5, 6], ['raider', 6, 6]);
    strike(s, 1, 1);
    expect(s.ships[1]).toMatchObject({ at: 4 * C + 3, hull: 2 });
    strike(s, 3, 1);
    expect(s.ships.slice(3).map((o) => o.hull)).toEqual([1, 1]);
  });
  it('makes a raider strike wherever it has been pushed to', () => {
    const s = sea(['cargo', 3, 4], ['raider', 2, 4], ['raider', 3, 3], ['tug', 2, 5]);
    s.ships[1]!.dir = 1;
    strike(s, 4, 0);
    expect(s.ships[1]!.at).toBe(3 * C + 2);
    volley(s);
    expect(s.ships.find((o) => o.kind === 'cargo')!.hull).toBe(2);
    expect(s.ships.find((o) => o.id === 3)!.hull).toBe(1);
  });
  it('sails merchants off the top and keeps escorts within reach', () => {
    const s = sea(['cargo', 3, 0], ['gun', 0, 8]);
    expect(reach(s, s.ships[1]!).every((c) => (c % C) + 8 - Math.floor(c / C) <= 3)).toBe(true);
    endTurn(s);
    expect(s.saved).toBe(1);
  });
});
