import { describe, expect, it } from 'vitest';
import { advise, BARE, burning, create, DIRS, doomed, endTurn, GRASS, HOUSE, LEVELS, result, standing, TREE, work, type State } from './logic';
import { STRINGS } from './strings';

const field = (kind: number, dir = 1, force = 0): State => {
  const s = create(0);
  s.land.fill(kind);
  s.fire.fill(0);
  s.heat.fill(0);
  s.winds = [{ dir, force }];
  s.turn = 0;
  return s;
};

describe('firebreak', () => {
  it('names every level', () => {
    for (const s of Object.values(STRINGS)) expect(new Set(s.names).size).toBe(LEVELS.length);
  });
  it.each(LEVELS.map((_, i) => [i + 1]))('level %i is lost by watching and won by good work', (n) => {
    const idle = create(n - 1);
    expect(burning(idle)).toBe(true);
    expect(idle.houses).toBeGreaterThanOrEqual(LEVELS[n - 1]!.houses - 1);
    for (let k = 0; !result(idle); k++) {
      expect(k).toBeLessThan(60);
      endTurn(idle);
    }
    expect(result(idle)!.won).toBe(false);
    const s = create(n - 1);
    for (let r = result(s); !r; r = result(s)) {
      const a = advise(s);
      if (a) expect(work(s, ...a)).toBe(true);
      else endTurn(s);
    }
    expect(result(s)!.won).toBe(true);
    expect(result(s)!.stars).toBeGreaterThanOrEqual(2);
  }, 30_000);
  it('burns exactly the squares it warned about', () => {
    const s = create(3);
    for (let k = 0; k < 8; k++) {
      const next = doomed(s);
      const was = s.fire.slice();
      endTurn(s);
      expect(Array.from(s.fire.keys()).filter((c) => s.fire[c] && !was[c])).toEqual(next);
    }
  });
  it('takes a turn to light grass and two for trees in still air', () => {
    const g = field(GRASS);
    g.fire[40] = 1;
    expect(doomed(g).sort((a, b) => a - b)).toEqual([31, 39, 41, 49]);
    const t = field(TREE);
    t.fire[40] = 3;
    expect(doomed(t)).toEqual([]);
    endTurn(t);
    expect(doomed(t)).toHaveLength(4);
  });
  it('runs with the wind, throws sparks over one gap, and stops at a double break', () => {
    const s = field(GRASS, 1, 2);
    s.fire[40] = 1;
    s.land[41] = BARE;
    expect(doomed(s)).toContain(42);
    s.land[42] = BARE;
    expect(doomed(s).some((c) => c % 9 > 4 && c >= 36 && c < 45)).toBe(false);
    expect(doomed(s)).not.toContain(40 + DIRS[3]![0]);
  });
  it('charges for work and refuses what makes no sense', () => {
    const s = field(TREE);
    s.land[0] = HOUSE;
    s.work = 5;
    expect(work(s, 'dig', 0)).toBe(false);
    expect(work(s, 'douse', 1)).toBe(false);
    expect(work(s, 'dig', 1)).toBe(true);
    s.fire[2] = 3;
    expect(work(s, 'douse', 2)).toBe(true);
    expect(s.work).toBe(0);
    expect(work(s, 'dig', 3)).toBe(false);
    expect(standing(s)).toBe(1);
  });
});
