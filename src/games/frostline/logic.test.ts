import { describe, expect, it } from 'vitest';
import { attack, create, endTurn, forecast, GRID, LEVELS, move, obey, reach, supplied, think, type State, type Unit } from './logic';
import { STRINGS } from './strings';

const bare = (): State => {
  const s = create(0);
  s.land.fill(0);
  s.units = [];
  return s;
};
const unit = (s: State, side: 0 | 1, kind: Unit['kind'], at: number): Unit => {
  const u: Unit = { side, kind, hp: 10, at, moved: false, fired: false, fed: true };
  s.units.push(u);
  s.held[at] = side;
  return u;
};

describe('frostline', () => {
  it.each(LEVELS.map((_, i) => [i + 1]))('level %i is fair ground and can be won', (n) => {
    for (const s of Object.values(STRINGS)) expect(s.names[n - 1]).toBeTruthy();
    const lv = LEVELS[n - 1]!;
    const first = create(n - 1, 1);
    expect([...create(n - 1, 2).land]).toEqual([...first.land]);
    expect(first.towns).toHaveLength(lv.towns);
    expect(new Set(first.units.map((u) => u.at)).size).toBe(first.units.length);
    let won = 0;
    for (let seed = 1; seed <= 14; seed++) {
      const s = create(n - 1, seed);
      for (let g = 0; s.winner === null; g++) {
        expect(g).toBeLessThan(2000);
        const o = think(s, s.side ? s.lv.bold : (seed % 3) * 0.3);
        if (o) obey(s, o);
        else endTurn(s);
      }
      won += s.winner === 0 ? 1 : 0;
    }
    expect(won).toBeGreaterThanOrEqual(2);
  }, 30_000);
  it('stops beside an enemy, pays double for forest and never crosses ice', () => {
    const s = bare();
    const u = unit(s, 0, 't', 35);
    s.land[36] = 2;
    s.land[34] = 1;
    unit(s, 1, 'i', 19);
    const r = reach(s, u);
    expect(r.has(36)).toBe(false);
    expect(r.get(34)).toBe(2);
    for (const c of r.keys()) expect(c === 19).toBe(false);
    expect(move(s, u, [...r.keys()].find((c) => GRID.far(c, 35) === 2)!)).toBe(true);
    expect(move(s, u, 35)).toBe(false);
  });
  it('starves a unit whose line is cut, and it fights at half strength', () => {
    const s = bare();
    s.held.fill(0);
    s.held[s.towns[0]!] = 1;
    const u = unit(s, 0, 'i', 4);
    for (const c of GRID.near[4]!) s.held[c] = 1;
    expect(supplied(s, 0).has(4)).toBe(false);
    const foe = unit(s, 1, 'i', GRID.near[4]![0]!);
    const strong = forecast(s, u, foe)[0];
    endTurn(s);
    endTurn(s);
    expect(u.fed).toBe(false);
    expect(u.hp).toBe(8);
    expect(forecast(s, u, foe)[0]).toBeLessThan(strong);
  });
  it('guns fire two hexes without an answer, and friends help', () => {
    const s = bare();
    const gun = unit(s, 0, 'g', 35);
    const foe = unit(s, 1, 'i', 33);
    expect(forecast(s, gun, foe)).toEqual([4, 0]);
    unit(s, 0, 'i', 34);
    expect(forecast(s, gun, foe)[0]).toBe(5);
    expect(attack(s, gun, foe)).toBe(true);
    expect(foe.hp).toBe(5);
    expect(attack(s, gun, foe)).toBe(false);
  });
  it('only counts towns still held after the enemy has moved', () => {
    const s = bare();
    unit(s, 0, 'i', s.towns[0]!);
    unit(s, 1, 'i', 3);
    endTurn(s);
    expect(s.winner).toBe(null);
    endTurn(s);
    expect(s.winner).toBe(0);
  });
});
