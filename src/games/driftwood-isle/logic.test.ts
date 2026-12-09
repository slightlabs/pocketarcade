import { describe, expect, it } from 'vitest';
import { CLIMATE, craft, createIsle, eat, idx, interact, isNight, N, raftNeed, sailOn, step, T, tileOf, walkTo, warmAt, type Ev, type Isle } from './logic';

const run = (g: Isle, secs: number) => {
  const ev: Ev[] = [];
  for (let t = 0; t < secs; t += 0.05) ev.push(...step(g, 0.05));
  return ev;
};
const find = (g: Isle, o: string) => g.cells.findIndex((c) => c.o === o);

describe('Driftwood Isle', () => {
  it('makes an island ringed by sea, with a camp on the beach and a raft site', () => {
    const g = createIsle(5, 'normal', 0);
    expect(g.cells).toHaveLength(N * N);
    expect(g.cells[0]!.g).toBe('water');
    expect(g.cells[idx(N / 2, N / 2)]!.g).toBe('grass');
    expect(g.cells[g.raftAt]!.o).toBe('raft');
    expect(g.cells[tileOf(g.x, g.y)]!.g).not.toBe('water');
    for (const o of ['tree', 'rock', 'palm', 'reeds', 'bush']) expect(find(g, o)).toBeGreaterThanOrEqual(0);
  });

  it('walks to a resource and gathers it', () => {
    const g = createIsle(5, 'normal', 0);
    const bush = find(g, 'bush');
    expect(walkTo(g, bush)).toBe(true);
    const ev = run(g, 40);
    expect(ev.some((e) => e.t === 'gain' && e.item === 'berry')).toBe(true);
    expect(g.cells[bush]!.o).toBe('stump');
  });

  it('tools change what you get', () => {
    const g = createIsle(5, 'normal', 0);
    const tree = find(g, 'tree');
    const ev: Ev[] = [];
    interact(g, tree, ev);
    expect(g.inv.wood).toBe(1);
    expect(ev.some((e) => e.t === 'need')).toBe(true);
    Object.assign(g.inv, { wood: 2, flint: 1 });
    expect(craft(g, 'axe')).toBe(true);
    expect(craft(g, 'axe')).toBe(false);
    const tree2 = find(g, 'tree');
    interact(g, tree2, []);
    expect(g.inv.wood).toBe(3);
  });

  it('stone needs a pickaxe; rope needs fibre', () => {
    const g = createIsle(5, 'normal', 0);
    interact(g, find(g, 'rock'), []);
    expect(g.inv.stone).toBe(0);
    g.tools.pick = true;
    interact(g, find(g, 'rock'), []);
    expect(g.inv.stone).toBe(2);
    g.inv.fiber = 3;
    expect(craft(g, 'rope')).toBe(true);
    expect(g.inv).toMatchObject({ fiber: 0, rope: 1 });
  });

  it('nights are cold away from a fire', () => {
    const g = createIsle(5, 'normal', 0);
    g.t = CLIMATE[0]!.day + 1;
    expect(isNight(g)).toBe(true);
    const hp = g.hp;
    run(g, 5);
    expect(g.hp).toBeLessThan(hp);
    Object.assign(g.inv, { wood: 3, flint: 1 });
    expect(craft(g, 'fire')).toBe(true);
    expect(warmAt(g, g.x, g.y)).toBe(true);
    const hp2 = g.hp;
    run(g, 5);
    expect(g.hp).toBeGreaterThanOrEqual(hp2);
  });

  it('fires burn down, take wood, and cook crabs', () => {
    const g = createIsle(5, 'normal', 0);
    Object.assign(g.inv, { wood: 4, flint: 1 });
    craft(g, 'fire');
    const fire = find(g, 'fire');
    const f0 = g.cells[fire]!.fuel;
    run(g, 2);
    expect(g.cells[fire]!.fuel).toBeLessThan(f0);
    interact(g, fire, []);
    expect(g.inv.wood).toBe(0);
    g.inv.crab = 2;
    interact(g, fire, []);
    expect(g.inv).toMatchObject({ crab: 0, cooked: 2 });
  });

  it('hunger falls and food restores it; starving hurts', () => {
    const g = createIsle(5, 'normal', 0);
    g.food = 40;
    g.inv.cooked = 1;
    eat(g);
    expect(g.food).toBe(72);
    g.food = 0;
    g.inv.berry = 0;
    const hp = g.hp;
    run(g, 3);
    expect(g.hp).toBeLessThan(hp);
  });

  it('a finished raft sails to the next isle, keeping tools and food only', () => {
    const g = createIsle(5, 'normal', 0);
    for (const k of ['wood', 'rope', 'stone'] as const) g.inv[k] = raftNeed(g, k);
    g.inv.coconut = 2;
    g.tools.axe = true;
    interact(g, g.raftAt, []);
    expect(g.phase).toBe('sailed');
    const next = sailOn(g);
    expect(next.isle).toBe(1);
    expect(next.tools.axe).toBe(true);
    expect(next.inv).toMatchObject({ wood: 0, coconut: 2 });
    expect(raftNeed(next, 'wood')).toBeGreaterThan(raftNeed(g, 'wood'));
    next.isle = 2;
    next.phase = 'sailed';
    expect(sailOn(next).phase).toBe('won');
  });

  it('dies when health runs out', () => {
    const g = createIsle(5, 'hard', 0);
    g.hp = 0.1;
    g.food = 0;
    const ev = run(g, 1);
    expect(g.phase).toBe('dead');
    expect(ev.some((e) => e.t === 'dead')).toBe(true);
  });

  it('a spear catches crabs on contact', () => {
    const g = createIsle(5, 'normal', 0);
    g.tools.spear = true;
    const cr = g.crabs[0]!;
    cr.x = g.x + 2;
    cr.y = g.y;
    cr.t = 5;
    cr.vx = cr.vy = 0;
    run(g, 0.1);
    expect(g.inv.crab).toBe(1);
    void T;
  });
});
