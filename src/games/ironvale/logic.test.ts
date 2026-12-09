import { describe, expect, it } from 'vitest';
import { bulldoze, buildStation, buyTrain, COLS, COST, createRail, deadline, goal, idx, layTrack, makeMap, MONTH, ROWS, route, served, step, trainXY, type Ind, type Rail } from './logic';

// A flat test board with chosen industries.
const board = (inds: Omit<Ind, 'id' | 'out' | 'acc'>[]): Rail => {
  const g = createRail(1, 'normal', 0);
  g.terrain = Array(COLS * ROWS).fill('grass');
  g.inds = inds.map((i, n) => ({ ...i, id: n + 1, out: 0, acc: 0 }));
  g.money = 100000;
  return g;
};
const line = (g: Rail, r: number, c0: number, c1: number) => {
  for (let c = c0; c <= c1; c++) layTrack(g, c, r);
};
const run = (g: Rail, secs: number) => {
  const ev = [];
  for (let t = 0; t < secs; t += 0.1) ev.push(...step(g, 0.1));
  return ev;
};

describe('Ironvale', () => {
  it('generates the same map from the same seed, with industries reachable', () => {
    const a = makeMap(5, 2);
    expect(makeMap(5, 2).terrain).toEqual(a.terrain);
    expect(a.inds.length).toBe(12);
    for (const i of a.inds) expect(a.terrain[idx(i.c, i.r)]).not.toBe('water');
  });

  it('track costs money; hills block it; bridges cost more', () => {
    const g = board([]);
    const m = g.money;
    expect(layTrack(g, 1, 1)).toBe(true);
    expect(g.money).toBe(m - COST.track);
    g.terrain[idx(2, 1)] = 'hill';
    expect(layTrack(g, 2, 1)).toBe(false);
    g.terrain[idx(3, 1)] = 'water';
    expect(layTrack(g, 3, 1)).toBe(true);
    expect(g.money).toBe(m - COST.track - COST.bridge);
    expect(layTrack(g, 1, 1)).toBe(false);
  });

  it('stations go on track and serve the eight tiles around them', () => {
    const g = board([{ k: 'farm', c: 2, r: 2 }]);
    expect(buildStation(g, 3, 3)).toBe(false);
    layTrack(g, 3, 3);
    expect(buildStation(g, 3, 3)).toBe(true);
    expect(served(g, g.stations[0]!).map((i) => i.k)).toEqual(['farm']);
  });

  it('routes follow the track, and trains need one', () => {
    const g = board([]);
    line(g, 5, 1, 8);
    expect(route(g, idx(1, 5), idx(8, 5))).toHaveLength(8);
    layTrack(g, 10, 5);
    expect(route(g, idx(1, 5), idx(10, 5))).toBeNull();
    buildStation(g, 1, 5);
    buildStation(g, 10, 5);
    expect(buyTrain(g, g.stations[0]!, g.stations[1]!)).toBeNull();
  });

  it('a farm to mill train delivers grain; the mill then makes flour for the town', () => {
    const g = board([
      { k: 'farm', c: 1, r: 4 },
      { k: 'mill', c: 8, r: 4 },
      { k: 'town', c: 8, r: 10 },
    ]);
    line(g, 5, 1, 8);
    for (let r = 6; r <= 9; r++) layTrack(g, 8, r);
    buildStation(g, 1, 5);
    buildStation(g, 8, 5);
    buildStation(g, 8, 9);
    const [farm, mill, town] = g.stations;
    expect(buyTrain(g, farm!, mill!)).toBeTruthy();
    expect(buyTrain(g, mill!, town!)).toBeTruthy();
    const ev = run(g, 60);
    expect(ev.some((e) => e.t === 'pay' && e.cargo === 'grain')).toBe(true);
    expect(ev.some((e) => e.t === 'pay' && e.cargo === 'flour')).toBe(true);
    expect(g.delivered).toBeGreaterThan(0);
  });

  it('trains move smoothly along their path', () => {
    const g = board([]);
    line(g, 5, 1, 6);
    buildStation(g, 1, 5);
    buildStation(g, 6, 5);
    const t = buyTrain(g, g.stations[0]!, g.stations[1]!)!;
    run(g, 2);
    const [c, r] = trainXY(t);
    expect(c).toBeGreaterThan(1);
    expect(r).toBe(5);
  });

  it('removing track sells broken trains', () => {
    const g = board([]);
    line(g, 5, 1, 6);
    buildStation(g, 1, 5);
    buildStation(g, 6, 5);
    buyTrain(g, g.stations[0]!, g.stations[1]!);
    const m = g.money;
    expect(bulldoze(g, 3, 5)).toBe(true);
    expect(g.trains).toHaveLength(0);
    expect(g.money).toBeGreaterThan(m);
  });

  it('trains cost upkeep each month', () => {
    const g = board([]);
    line(g, 5, 1, 3);
    buildStation(g, 1, 5);
    buildStation(g, 3, 5);
    buyTrain(g, g.stations[0]!, g.stations[1]!);
    const m = g.money;
    run(g, MONTH + 0.2);
    expect(g.money).toBe(m - COST.upkeep);
  });

  it('meeting the goal wins; the deadline loses', () => {
    const g = board([]);
    g.delivered = goal(g);
    expect(run(g, 0.1).some((e) => e.t === 'won')).toBe(true);
    const h = board([]);
    h.t = deadline(h) * MONTH - 0.05;
    run(h, 0.2);
    expect(h.phase).toBe('lost');
  });

  it('harder settings set bigger goals and smaller budgets', () => {
    const e = createRail(1, 'easy', 0);
    const hd = createRail(1, 'hard', 0);
    expect(goal(hd)).toBeGreaterThan(goal(e));
    expect(hd.money).toBeLessThan(e.money);
  });
});
