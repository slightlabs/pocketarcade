import { describe, expect, it } from 'vitest';
import { advance, at, BEACON_POP, COST, createHaven, foodCap, housing, landCost, N, problem, protectedBySpire, repair, score, season, staffing, apply, yields, type HavenState } from './logic';

const mid = (N - 1) / 2;
/** First empty land tile, optionally matching a test. */
const emptyTile = (s: HavenState, ok: (i: number) => boolean = () => true) =>
  s.tiles.findIndex((t, i) => t.land && !t.b && !t.feat && ok(i));

describe('Skyhaven', () => {
  it('founds an island with a house, trees and rocks', () => {
    for (let seed = 1; seed < 20; seed++) {
      const s = createHaven(seed);
      expect(s.tiles).toHaveLength(N * N);
      expect(s.tiles[at(mid, mid)]!.b).toBe('house');
      expect(s.tiles.filter((t) => t.land).length).toBeGreaterThan(30);
      expect(s.tiles.some((t) => t.feat === 1)).toBe(true);
      expect(s.tiles.some((t) => t.feat === 2)).toBe(true);
      expect(housing(s)).toBe(4);
    }
  });

  it('building costs resources and checks the rules', () => {
    const s = createHaven(1);
    const i = emptyTile(s);
    expect(problem(s, i, 'house')).toBeNull();
    apply(s, i, 'house');
    expect(s.wood).toBe(40 - COST.house.wood);
    expect(problem(s, i, 'farm')).toBe('taken');
    const tree = s.tiles.findIndex((t) => t.feat === 1);
    expect(problem(s, tree, 'farm')).toBe('clearFirst');
    s.wood = 0;
    expect(problem(s, emptyTile(s), 'farm')).toBe('wood');
    expect(problem(s, s.tiles.findIndex((t) => !t.land), 'house')).toBe('sky');
    s.wood = s.stone = 999;
    expect(problem(s, emptyTile(s), 'beacon')).toBe('needPop');
  });

  it('lumber needs trees beside it, quarries need rocks', () => {
    const s = createHaven(2);
    s.wood = s.stone = 100;
    const nearTree = emptyTile(s, (i) => [i - 1, i + 1, i - N, i + N].some((j) => s.tiles[j]?.feat === 1));
    const farFromAll = emptyTile(s, (i) => [-N - 1, -N, -N + 1, -1, 1, N - 1, N, N + 1].every((d) => !s.tiles[i + d]?.feat));
    expect(problem(s, nearTree, 'lumber')).toBeNull();
    expect(problem(s, farFromAll, 'lumber')).toBe('needTree');
    expect(problem(s, farFromAll, 'quarry')).toBe('needRock');
  });

  it('a day passes after one unit of time: settlers eat, farms feed them', () => {
    const s = createHaven(3);
    const before = s.food;
    advance(s, 1);
    expect(s.day).toBe(1);
    expect(s.food).toBe(before - 4);
    const f = emptyTile(s);
    apply(s, f, 'farm');
    expect(staffing(s).get(f)).toBe(2);
    expect(yields(s).food).toBe(6);
  });

  it('farms rest in winter, and windmills boost farms beside them', () => {
    const s = createHaven(4);
    s.wood = s.stone = 200;
    const f = emptyTile(s, (i) => s.tiles[i + 1]?.land === true && !s.tiles[i + 1]!.b && !s.tiles[i + 1]!.feat);
    apply(s, f, 'farm');
    apply(s, f + 1, 'mill');
    expect(yields(s).food).toBe(9);
    s.day = 18;
    expect(season(s.day)).toBe(3);
    expect(yields(s).food).toBeCloseTo(9 * 0.25);
  });

  it('starving settlers leave, and the run is lost when none remain', () => {
    const s = createHaven(5);
    s.food = 0;
    s.pop = 1;
    const ev = advance(s, 1);
    expect(s.pop).toBe(0);
    expect(s.phase).toBe('lost');
    expect(ev.some((e) => e.t === 'lost')).toBe(true);
  });

  it('settlers arrive when there is room, food and good cheer', () => {
    const s = createHaven(6);
    s.wood = 100;
    apply(s, emptyTile(s), 'house');
    s.food = 50;
    s.happy = 80;
    let arrived = 0;
    for (let d = 0; d < 6; d++) arrived += advance(s, 1).filter((e) => e.t === 'arrive').length;
    expect(arrived).toBeGreaterThan(0);
    expect(s.pop).toBeLessThanOrEqual(housing(s));
    expect(s.peak).toBe(Math.max(4, s.pop));
  });

  it('stores raise the caps', () => {
    const s = createHaven(7);
    s.wood = s.stone = 100;
    const cap = foodCap(s);
    apply(s, emptyTile(s), 'store');
    expect(foodCap(s)).toBe(cap + 100);
  });

  it('storms are announced, break buildings, and spires protect', () => {
    const s = createHaven(8);
    s.food = 500;
    s.wood = s.stone = 300;
    const spireAt = at(mid, mid + 1);
    s.tiles[spireAt] = { land: true, feat: 0, b: null, broken: false };
    apply(s, spireAt, 'spire');
    expect(protectedBySpire(s, at(mid, mid))).toBe(true);
    const warn = advance(s, s.stormDay - 1 - s.day);
    expect(warn.some((e) => e.t === 'warn')).toBe(true);
    const ev = advance(s, 1);
    const storm = ev.find((e) => e.t === 'storm');
    expect(storm).toBeTruthy();
    expect(s.tiles[at(mid, mid)]!.broken).toBe(false);
    expect(s.stormDay).toBeGreaterThan(s.day);
  });

  it('broken buildings cost wood to repair and stop working meanwhile', () => {
    const s = createHaven(9);
    const f = emptyTile(s);
    apply(s, f, 'farm');
    s.tiles[f]!.broken = true;
    expect(staffing(s).has(f)).toBe(false);
    s.wood = 3;
    expect(repair(s, f)).toBe(false);
    s.wood = 10;
    expect(repair(s, f)).toBe(true);
    expect(s.wood).toBe(5);
  });

  it('grows land next to the island for rising stone', () => {
    const s = createHaven(10);
    s.stone = 100;
    const sky = s.tiles.findIndex((t, i) => !t.land && [i - 1, i + 1, i - N, i + N].some((j) => s.tiles[j]?.land && Math.abs((j % N) - (i % N)) <= 1));
    const c0 = landCost(s);
    apply(s, sky, 'land');
    expect(s.tiles[sky]!.land).toBe(true);
    expect(s.stone).toBe(100 - c0);
    expect(landCost(s)).toBeGreaterThan(c0);
    expect(problem(s, 0, 'land')).not.toBeNull();
  });

  it('clearing a tree gives wood; removing a building refunds half', () => {
    const s = createHaven(11);
    const tree = s.tiles.findIndex((t) => t.feat === 1 && !t.b);
    const w = s.wood;
    apply(s, tree, 'clear');
    expect(s.wood).toBe(w + 4);
    apply(s, tree, 'house');
    apply(s, tree, 'clear');
    expect(s.tiles[tree]!.b).toBeNull();
    expect(s.wood).toBe(w + 4 - 10 + 5);
  });

  it('lighting the beacon with enough settlers wins', () => {
    const s = createHaven(12);
    s.wood = s.stone = 200;
    s.pop = s.peak = BEACON_POP;
    apply(s, emptyTile(s), 'beacon');
    expect(s.phase).toBe('won');
    expect(score(s)).toBeGreaterThan(1000 + BEACON_POP * 20 - 1);
    expect(advance(s, 5)).toEqual([]);
  });

  it('survives JSON round trips (the save format)', () => {
    const s = createHaven(13);
    advance(s, 3.5);
    const t = JSON.parse(JSON.stringify(s)) as HavenState;
    advance(s, 2);
    advance(t, 2);
    expect(t).toEqual(s);
  });
});
