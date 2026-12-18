import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import { botBuild, playGame } from './bot';
import {
  build,
  COLS,
  createWardState,
  distanceField,
  ENTRY,
  EXIT,
  packWard,
  placeProblem,
  routeFromEntry,
  sell,
  startWave,
  step,
  towerStats,
  unpackWard,
  upgrade,
  upgradeCost,
  waveList,
  type WardState,
} from './logic';

/** An empty map (no rocks) for precise tests. */
const empty = (gold = 10_000): WardState => {
  const s = createWardState(createRng(1), 'normal');
  s.rocks.fill(0);
  s.gold = gold;
  s.dist = distanceField(s);
  return s;
};

describe('Lumen Ward', () => {
  it('always deals a map with an open path', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const s = createWardState(createRng(seed));
      expect(routeFromEntry(s).at(-1)).toEqual(EXIT);
      expect(s.rocks.reduce((a, b) => a + b, 0)).toBeGreaterThanOrEqual(6);
    }
  });

  it('the same seed gives the same map', () => {
    expect(createWardState(createRng(7)).rocks).toEqual(createWardState(createRng(7)).rocks);
  });

  it('towers reshape the route, but can never seal it', () => {
    const s = empty();
    const straight = routeFromEntry(s).length;
    // A wall across row 6 with one gap at the far left.
    for (let c = 1; c < COLS; c++) expect(build(s, 'beam', c, 6)).toBe(true);
    expect(routeFromEntry(s).length).toBeGreaterThan(straight);
    expect(placeProblem(s, 0, 6)).toBe('Would block the path');
    expect(build(s, 'beam', 0, 6)).toBe(false);
    expect(placeProblem(s, ENTRY.c, ENTRY.r)).toBe('Keep the gate clear');
  });

  it('costs gold, upgrades up to level 3, and refunds 70% when sold', () => {
    const s = empty(200);
    expect(build(s, 'beam', 2, 3)).toBe(true);
    expect(s.gold).toBe(150);
    const cost = upgradeCost(s.towers[0]!);
    expect(upgrade(s, 2, 3)).toBe(true);
    expect(s.gold).toBe(150 - cost);
    s.gold = 1000;
    expect(upgrade(s, 2, 3)).toBe(true);
    expect(upgrade(s, 2, 3)).toBe(false);
    const spent = s.towers[0]!.spent;
    const before = s.gold;
    expect(sell(s, 2, 3)).toBe(true);
    expect(s.gold).toBe(before + Math.floor(spent * 0.7));
    expect(s.towers).toHaveLength(0);
  });

  it('refuses a tower it cannot afford', () => {
    const s = empty(30);
    expect(build(s, 'beam', 2, 3)).toBe(false);
    expect(s.towers).toHaveLength(0);
  });

  it('prisms boost the towers next to them', () => {
    const s = empty();
    build(s, 'beam', 2, 3);
    const plain = towerStats(s, s.towers[0]!);
    build(s, 'prism', 3, 3);
    const boosted = towerStats(s, s.towers[0]!);
    expect(boosted.dmg).toBeGreaterThan(plain.dmg);
    expect(boosted.range).toBeGreaterThan(plain.range);
  });

  it('shadows that reach the lantern cost lives, and an idle player loses', { timeout: 30_000 }, () => {
    const s = empty();
    const lives = s.lives;
    startWave(s);
    for (let i = 0; i < 30 * 60 && s.phase === 'wave'; i++) step(s, 1 / 30);
    expect(s.lives).toBe(lives - waveList(1).length);
    const idle = playGame(createWardState(createRng(3)), () => {});
    expect(idle.phase).toBe('lost');
  });

  it("won't trap a shadow mid-wave", () => {
    const s = empty();
    startWave(s);
    for (let i = 0; i < 30 * 3; i++) step(s, 1 / 30);
    const e = s.enemies[0]!;
    expect(placeProblem(s, e.to.c, e.to.r)).toBe('Shadow in the way');
  });

  it('bosses come every fifth wave', () => {
    expect(waveList(5).some((e) => e.kind === 'boss')).toBe(true);
    expect(waveList(6).some((e) => e.kind === 'boss')).toBe(false);
  });

  it('a sensible player can win on Easy', { timeout: 30_000 }, () => {
    const rng = createRng(4);
    const s = playGame(createWardState(rng, 'easy'), (st) => botBuild(st, 1, rng));
    expect(s.phase).toBe('won');
    expect(s.score).toBeGreaterThan(5000);
  });
});

describe('starting again from a wave', () => {
  it('survives JSON and refuses anything broken', () => {
    const s = createWardState(createRng(3), 'normal');
    s.gold = 500;
    const spot = [...Array(COLS).keys()].find((c) => !placeProblem(s, c, 5))!;
    expect(build(s, 'beam', spot, 5)).toBe(true);
    Object.assign(s, { wave: 7, lives: 1, score: 900, kills: 40 });
    const json = JSON.parse(JSON.stringify(packWard(s)));
    const r = unpackWard(json, 'normal')!;
    expect(r).toMatchObject({ wave: 7, gold: s.gold, score: 900, kills: 40, phase: 'build', lives: 10 });
    expect([...r.rocks]).toEqual([...s.rocks]);
    expect([...r.dist]).toEqual([...s.dist]);
    expect(r.towers).toEqual(s.towers);
    expect(startWave(r)).toBe(true);
    expect(r.wave).toBe(8);
    for (const bad of [null, 'x', {}, { ...json, wave: 99 }, { ...json, rocks: [1] }, { ...json, towers: [{ kind: 'nope' }] }]) expect(unpackWard(bad, 'normal')).toBeNull();
  });
});
