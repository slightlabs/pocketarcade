import { describe, expect, it } from 'vitest';
import { capacity, CELL, COLS, createSub, dive, dock, DOCK, makeWorld, maxAir, rescue, RELIC_ROWS, ROWS, safeDepth, score, solidAt, step, SURFACE, upCost, upgrade, VALUE, type Sub } from './logic';

const quiet = (s: Sub) => (s.world.critters = []);
const reach = (seed: number) => {
  const w = makeWorld({ seed }, 'normal');
  const seen = new Uint8Array(COLS * ROWS);
  const q = [2 * COLS + 3];
  seen[q[0]!] = 1;
  for (let h = 0; h < q.length; h++) {
    const i = q[h]!;
    for (const d of [1, -1, COLS, -COLS]) {
      const j = i + d;
      if (j < 0 || j >= COLS * ROWS || seen[j] || w.cells[j] || Math.abs((j % COLS) - (i % COLS)) > 1) continue;
      seen[j] = 1;
      q.push(j);
    }
  }
  return { w, seen };
};

describe('Deepwake', () => {
  it('generates the same cave from the same seed, with five reachable relics', () => {
    expect(makeWorld({ seed: 4 }, 'normal').cells).toEqual(makeWorld({ seed: 4 }, 'normal').cells);
    for (const seed of [1, 2, 3, 77, 9001]) {
      const { w, seen } = reach(seed);
      const relics = w.items.filter((i) => i.k === 'relic');
      expect(relics).toHaveLength(RELIC_ROWS.length);
      for (const it of w.items) expect(seen[Math.floor(it.y / CELL) * COLS + Math.floor(it.x / CELL)]).toBe(1);
    }
  });

  it('thrust moves the sub and rock stops it', () => {
    const s = createSub(5, 'normal');
    quiet(s);
    dive(s);
    const x = s.x;
    for (let i = 0; i < 30; i++) step(s, 1 / 60, 1, 0);
    expect(s.x).toBeGreaterThan(x);
    for (let i = 0; i < 600; i++) step(s, 1 / 60, -1, 0);
    expect(solidAt(s.world, s.x, s.y)).toBe(false);
    expect(s.x).toBeGreaterThan(CELL);
  });

  it('air drains underwater, refills at the surface, and running out strands the sub', () => {
    const s = createSub(5, 'normal');
    quiet(s);
    dive(s);
    s.x = 300;
    s.y = SURFACE + 60;
    s.world.cells.fill(0, 0, COLS * 10);
    const a = s.air;
    step(s, 0.5, 0, 0);
    expect(s.air).toBeLessThan(a);
    s.air = 0.01;
    const ev = step(s, 0.1, 0, 0);
    expect(s.phase).toBe('lost');
    expect(ev.some((e) => e.t === 'lost')).toBe(true);
  });

  it('collects loot until the hold is full; relics always fit', () => {
    const s = createSub(5, 'normal');
    quiet(s);
    dive(s);
    s.world.items = [];
    for (let i = 0; i < capacity(s) + 2; i++) s.world.items.push({ x: s.x, y: s.y, k: 'gold', got: false, id: i });
    s.world.items.push({ x: s.x, y: s.y, k: 'relic', got: false, id: 99 });
    step(s, 1 / 60, 0, 0);
    expect(s.cargo.filter((k) => k === 'gold')).toHaveLength(capacity(s));
    expect(s.cargo).toContain('relic');
  });

  it('docking sells the haul, banks relics and refills', () => {
    const s = createSub(5, 'normal');
    dive(s);
    s.cargo = ['gold', 'gem', 'relic'];
    s.air = 3;
    s.hull = 40;
    expect(dock(s)).toBe(VALUE.gold + VALUE.gem + VALUE.relic);
    expect(s.relics).toBe(1);
    expect(s.air).toBe(maxAir(s));
    expect(s.hull).toBe(100);
    expect(s.phase).toBe('dock');
  });

  it('returning slowly to the dock docks automatically', () => {
    const s = createSub(5, 'normal');
    quiet(s);
    dive(s);
    s.cargo = ['shell'];
    s.x = DOCK.x;
    s.y = DOCK.y;
    s.vx = s.vy = 0;
    const ev = step(s, 1 / 60, 0, 0);
    expect(ev.some((e) => e.t === 'dock')).toBe(true);
    expect(s.money).toBe(VALUE.shell);
  });

  it('going below the safe depth crushes the hull', () => {
    const s = createSub(5, 'normal');
    quiet(s);
    dive(s);
    const deep = s.world.cells.findIndex((c, i) => !c && Math.floor(i / COLS) * CELL > safeDepth(s) + CELL * 3 && !s.world.cells[i + COLS] === false);
    s.x = (deep % COLS) * CELL + CELL / 2;
    s.y = Math.floor(deep / COLS) * CELL + CELL / 2;
    const h = s.hull;
    step(s, 0.5, 0, 0);
    expect(s.hull).toBeLessThan(h);
  });

  it('creatures hurt, then grant a moment of safety', () => {
    const s = createSub(5, 'normal');
    dive(s);
    s.world.critters = [{ k: 'eel', x: s.x, y: s.y, vx: 0, vy: 0, home: s.y - CELL / 2, t: 0 }];
    step(s, 1 / 60, 0, 0);
    const h = s.hull;
    expect(h).toBeLessThan(100);
    s.world.critters[0]!.x = s.x;
    step(s, 1 / 60, 0, 0);
    expect(s.hull).toBe(h);
  });

  it('upgrades cost coins and improve the sub', () => {
    const s = createSub(5, 'normal');
    expect(upgrade(s, 'tank')).toBe(false);
    s.money = 10000;
    const air = maxAir(s);
    const safe = safeDepth(s);
    expect(upgrade(s, 'tank')).toBe(true);
    expect(upgrade(s, 'hull')).toBe(true);
    expect(maxAir(s)).toBeGreaterThan(air);
    expect(safeDepth(s)).toBeGreaterThan(safe);
    expect(upCost(s, 'tank')).toBeGreaterThan(upCost(s, 'lamp'));
  });

  it('a stranded sub is towed home, losing its haul; relics return to the cave', () => {
    const s = createSub(5, 'normal');
    dive(s);
    const relic = s.world.items.find((i) => i.k === 'relic')!;
    relic.got = true;
    relic.held = true;
    s.cargo = ['gem', 'relic'];
    s.money = 500;
    s.phase = 'lost';
    rescue(s);
    expect(s.phase).toBe('dock');
    expect(s.cargo).toEqual([]);
    expect(relic.got).toBe(false);
    expect(s.money).toBeLessThan(500);
  });

  it('banking the fifth relic wins, and score rewards relics', () => {
    const s = createSub(5, 'normal');
    dive(s);
    s.relics = 4;
    s.cargo = ['relic'];
    dock(s);
    expect(s.phase).toBe('won');
    expect(score(s)).toBeGreaterThanOrEqual(25000);
  });
});
