import { describe, expect, it } from 'vitest';
import { create, LEVELS, play, POINTS, result, route, think, trade } from './logic';
import { STRINGS } from './strings';

describe('silk roads', () => {
  it('names every level and every town', () => {
    for (const s of Object.values(STRINGS)) {
      expect(new Set(s.names).size).toBe(LEVELS.length);
      expect(new Set(s.towns).size).toBe(Math.max(...LEVELS.map((l) => l.towns)));
    }
  });
  it.each(LEVELS.map((lv, i) => [i + 1, lv] as const))('map %i is joined up, and good play wins often', (n, lv) => {
    let won = 0;
    for (let k = 1; k <= 30; k++) {
      const s = create(n - 1, k);
      for (let t = 1; t < s.towns.length; t++) expect(route(s, 0, 0, t)).not.toBeNull();
      for (const p of s.players) expect(p.contracts).toHaveLength(lv.contracts);
      while (!result(s)) expect(play(s, s.turn ? think(s, lv.slip, lv.mean) : think(s))).toBe(true);
      won += result(s)!.won ? 1 : 0;
    }
    expect(won).toBeGreaterThanOrEqual(10);
  }, 60_000);
  it('loses if you only ever trade', () => {
    const s = create(0, 1);
    while (!result(s)) play(s, s.turn ? think(s) : -1);
    expect(result(s)!.won).toBe(false);
  });
  it('charges for a road, scores it and shuts it to others', () => {
    const s = create(1, 1);
    const i = s.roads.findIndex((r) => r.len <= 4);
    const r = s.roads[i]!;
    s.players[0]!.coins = r.len;
    expect(play(s, i)).toBe(true);
    expect(s.players[0]).toMatchObject({ coins: 0 });
    expect(s.players[0]!.points).toBeGreaterThanOrEqual(POINTS[r.len]!);
    expect(route(s, 0, r.a, r.b)!.cost).toBe(0);
    expect(route(s, 1, r.a, r.b)?.roads ?? []).not.toContain(i);
    expect(play(s, i)).toBe(false);
  });
  it('pays a contract when its towns are joined, and trading improves', () => {
    const s = create(0, 1);
    const c = s.players[0]!.contracts[0]!;
    const was = trade(s, 0);
    const way = route(s, 0, c.a, c.b)!.roads;
    for (const i of way) {
      s.turn = 0;
      s.players[0]!.coins = 9;
      expect(c.done).toBe(false);
      play(s, i);
    }
    expect(c.done).toBe(true);
    expect(trade(s, 0)).toBe(was + s.players[0]!.contracts.filter((k) => k.done).length);
  });
});
