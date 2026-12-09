import { describe, expect, it } from 'vitest';
import { act, buy, buySeeds, COLS, COST, createFarm, cropById, DAYS, endDay, ripe, score, SEASONS, sellPrice, START_ROWS, tileAt, upgradeCost } from './logic';

const grow = (f: ReturnType<typeof createFarm>, c: number, r: number, days: number) => {
  for (let d = 0; d < days; d++) {
    act(f, c, r, 'can');
    endDay(f);
  }
};

describe('Hearthfield', () => {
  it('starts in spring with three rows, turnip seeds and full energy', () => {
    const f = createFarm(1, 'normal');
    expect(f.rows).toBe(START_ROWS);
    expect(f.seeds.turnip).toBe(6);
    expect(f.energy).toBe(100);
    expect(tileAt(f, 0, START_ROWS)).toBeNull();
    expect(f.requests).toHaveLength(3);
  });

  it('tilling, planting and watering cost energy', () => {
    const f = createFarm(1, 'normal');
    expect(act(f, 0, 0, 'seed', 'turnip').ok).toBe(false);
    expect(act(f, 0, 0, 'hoe').what).toBe('till');
    expect(act(f, 0, 0, 'seed', 'turnip').what).toBe('plant');
    expect(f.seeds.turnip).toBe(5);
    expect(act(f, 0, 0, 'can').what).toBe('water');
    expect(act(f, 0, 0, 'can').ok).toBe(false);
    expect(f.energy).toBe(100 - COST.till - COST.plant - COST.water);
  });

  it('a crop grows only on days it was watered, then harvests and ships overnight', () => {
    const f = createFarm(1, 'normal');
    f.rainTomorrow = false;
    act(f, 0, 0, 'hoe');
    act(f, 0, 0, 'seed', 'turnip');
    endDay(f); // unwatered: no growth
    const p = tileAt(f, 0, 0)!.plant!;
    expect(p.age).toBe(0);
    expect(p.perfect).toBe(false);
    grow(f, 0, 0, cropById('turnip').grow);
    expect(ripe(p)).toBe(true);
    const gold = f.gold;
    const res = act(f, 0, 0, 'hoe');
    expect(res.what).toBe('harvest');
    expect(res.gold).toBe(sellPrice(f, 'turnip', false));
    expect(tileAt(f, 0, 0)!.plant).toBeNull();
    endDay(f);
    expect(f.gold).toBe(gold + res.gold!);
  });

  it('perfectly watered crops sell for more, and regrowing crops stay planted', () => {
    const f = createFarm(1, 'normal');
    f.gold = 5000;
    buySeeds(f, 'berry', 1);
    act(f, 1, 0, 'hoe');
    act(f, 1, 0, 'seed', 'berry');
    grow(f, 1, 0, cropById('berry').grow);
    const res = act(f, 1, 0, 'hoe');
    expect(res.gold).toBe(sellPrice(f, 'berry', true));
    expect(res.gold).toBeGreaterThan(cropById('berry').sell);
    const p = tileAt(f, 1, 0)!.plant!;
    expect(p).not.toBeNull();
    expect(ripe(p)).toBe(false);
    grow(f, 1, 0, cropById('berry').regrow);
    expect(ripe(p)).toBe(true);
  });

  it('rain and sprinklers water the field each morning', () => {
    const f = createFarm(1, 'normal');
    f.gold = 5000;
    expect(buy(f, 'sprinkler')).toBe(true);
    act(f, 0, 0, 'hoe');
    act(f, 2, 2, 'hoe');
    act(f, 1, 1, 'sprinkler');
    f.rainTomorrow = false;
    endDay(f);
    expect(tileAt(f, 0, 0)!.wet).toBe(true);
    expect(tileAt(f, 2, 2)!.wet).toBe(true);
    act(f, 5, 0, 'hoe');
    f.rainTomorrow = true;
    endDay(f);
    expect(f.rain).toBe(true);
    expect(tileAt(f, 5, 0)!.wet).toBe(true);
  });

  it('the copper can waters three by three', () => {
    const f = createFarm(1, 'normal');
    f.gold = 5000;
    buy(f, 'can');
    for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) act(f, c, r, 'hoe');
    act(f, 1, 1, 'can');
    expect([0, 1, 2].every((c) => [0, 1, 2].every((r) => tileAt(f, c, r)!.wet))).toBe(true);
  });

  it('upgrades cost gold and grow the farm', () => {
    const f = createFarm(1, 'normal');
    expect(buy(f, 'row')).toBe(false);
    f.gold = 10000;
    const cost = upgradeCost(f, 'row');
    expect(buy(f, 'row')).toBe(true);
    expect(f.rows).toBe(START_ROWS + 1);
    expect(f.gold).toBe(10000 - cost);
    expect(upgradeCost(f, 'row')).toBeGreaterThan(cost);
    buy(f, 'energy');
    endDay(f);
    expect(f.energy).toBe(120);
  });

  it('filling a request pays its reward', () => {
    const f = createFarm(1, 'normal');
    const q = f.requests.find((r) => r.id === 'turnip')!;
    q.got = q.n - 1;
    act(f, 0, 0, 'hoe');
    act(f, 0, 0, 'seed', 'turnip');
    tileAt(f, 0, 0)!.plant!.age = 99;
    const gold = f.gold;
    act(f, 0, 0, 'hoe');
    expect(f.done).toBe(1);
    expect(f.gold).toBe(gold + q.reward);
  });

  it('seasons turn after twenty days, crops wither, and the year ends after three', () => {
    const f = createFarm(1, 'normal');
    act(f, 0, 0, 'hoe');
    act(f, 0, 0, 'seed', 'turnip');
    for (let d = 0; d < DAYS; d++) endDay(f);
    expect(f.season).toBe(1);
    expect(tileAt(f, 0, 0)!.plant!.dead).toBe(true);
    expect(f.requests[0]!.id).toBe('tomato');
    expect(buySeeds(f, 'turnip')).toBe(false);
    for (let d = 0; d < DAYS * (SEASONS - 1); d++) endDay(f);
    expect(f.over).toBe(true);
    expect(score(f)).toBeGreaterThanOrEqual(0);
  });

  it('runs out of energy', () => {
    const f = createFarm(1, 'normal');
    let n = 0;
    for (let i = 0; i < COLS * START_ROWS; i++) if (act(f, i % COLS, Math.floor(i / COLS), 'hoe').ok) n++;
    expect(n).toBe(COLS * START_ROWS);
    f.energy = 0;
    expect(act(f, 0, 0, 'can').why).toBe('energy');
  });
});
