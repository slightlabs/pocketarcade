import { describe, expect, it } from 'vitest';
import { act, CELLS, create, endTurn, FELL, LEVELS, MAX_LIGHT, option, RAYS, shaded, think, type State } from './logic';
import { STRINGS } from './strings';

const bare = (): State => {
  const s = create(0, 1);
  s.who.fill(-1);
  s.size.fill(0);
  return s;
};
const at = (q: number, r: number) => CELLS.findIndex((c) => c.q === q && c.r === r);

describe('sunhollow', () => {
  it('names every level and has 37 spaces', () => {
    for (const s of Object.values(STRINGS)) expect(new Set(s.names).size).toBe(LEVELS.length);
    expect(CELLS).toHaveLength(37);
  });
  it('sets stones out evenly for both sides', () => {
    for (const lv of LEVELS) {
      const r = (lv.rocks ?? '').split(' ').filter(Boolean).map((x) => x.split(':').map(Number) as [number, number]);
      for (const [c, h] of r) expect(r.some(([d, k]) => d === 36 - c && k === h)).toBe(true);
    }
  });
  it.each(LEVELS.map((_, i) => [i + 1]))('level %i can be won', (n) => {
    const won = Array.from({ length: 25 }, (_, k) => k + 1).some((seed) => {
      const s = create(n - 1, seed);
      while (!s.over) {
        const a = think(s, s.active ? s.lv.slip : 0.5);
        if (a) expect(act(s, a)).toBe(true);
        else endTurn(s);
        for (const l of s.light) expect(l >= 0 && l <= MAX_LIGHT).toBe(true);
      }
      return s.score[0] > s.score[1];
    });
    expect(won).toBe(true);
  }, 60_000);
  it('casts shadows as long as the tree, on trees no bigger than it', () => {
    const s = bare();
    const [dq, dr] = RAYS[0]!;
    s.who[at(-2, 0)] = 1;
    s.size[at(-2, 0)] = 2;
    for (const [k, z, dark] of [[1, 1, true], [1, 2, true], [1, 3, false], [2, 2, true], [3, 1, false]] as const) {
      const c = at(-2 + dq * k, dr * k);
      s.who[c] = 0;
      s.size[c] = z;
      expect(shaded(s, c, 0), `${k} away, size ${z}`).toBe(dark);
      s.who[c] = -1;
    }
  });
  it('charges for planting, growing and felling, once a turn each', () => {
    const s = bare();
    const c = at(0, 0);
    s.who[c] = 0;
    s.size[c] = 2;
    s.light[0] = 9;
    expect(act(s, { kind: 'grow', at: c })).toBe(true);
    expect(s.light[0]).toBe(6);
    expect(option(s, c)!.ready).toBe(false);
    s.used.fill(0);
    expect(act(s, { kind: 'fell', at: c })).toBe(true);
    expect(s.score[0]).toBe(FELL[3]);
    expect(option(s, at(3, 0))).toBe(null);
  });
});
