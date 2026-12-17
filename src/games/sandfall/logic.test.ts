import { describe, expect, it } from 'vitest';
import {
  apply, at, bloomed, dig, DIRT, draw, EMPTY, emptyWorld, FIRE, GH, GW, inkOf, LAVA, LEVELS, lost, makeWorld, newProgress, pack, parFor, PER_WORLD, PLANK, PLANT, put, replay, ROCK, SAND, solution, sow, starsFor, STEAM, step, unlocked, unpack, WATER, won, WOOD, WORLDS,
  type World,
} from './logic';

const count = (w: World, m: number) => w.cells.reduce((n, c) => n + (c === m ? 1 : 0), 0);
const run = (w: World, n: number) => {
  for (let k = 0; k < n; k++) step(w);
};

describe('sandfall levels', () => {
  it('has forty, in five worlds', () => expect(LEVELS).toBe(WORLDS * PER_WORLD));

  it.each(Array.from({ length: LEVELS }, (_, i) => [i + 1]))('level %i is won by its solution, for three stars, and not by waiting', (n) => {
    const r = replay(n - 1);
    expect(r.secs).toBeGreaterThan(0);
    expect(lost(r.world)).toBe(false);
    expect(starsFor(r.world.spent, parFor(n - 1))).toBe(3);
    const idle = makeWorld(n - 1);
    run(idle, 900);
    expect(won(idle)).toBe(false);
  });

  it('jars and seeds sit on the board, and solutions only use the tools on offer', () => {
    for (let lv = 0; lv < LEVELS; lv++) {
      const w = makeWorld(lv);
      for (const j of w.jars) expect(j.x >= 0 && j.x + 12 <= GW && j.y + 12 <= GH, `level ${lv + 1}`).toBe(true);
      for (const p of w.plants) expect(p.y - p.need, `level ${lv + 1}`).toBeGreaterThan(0);
      if (solution(lv).some((s) => s.tool === 'draw')) expect(inkOf(lv), `level ${lv + 1}`).toBeGreaterThan(0);
    }
  });
});

describe('sandfall rules', () => {
  it('never makes or loses sand', () => {
    const w = emptyWorld(3);
    for (let i = 0; i < 400; i++) put(w, at(20 + (i % 40), 10 + Math.floor(i / 40)), SAND);
    run(w, 400);
    expect(count(w, SAND)).toBe(400);
    // It has settled into a heap: nothing hangs in the air.
    for (let x = 0; x < GW; x++) for (let y = 0; y < GH - 1; y++) if (w.cells[at(x, y)] === SAND) expect(w.cells[at(x, y + 1)]).toBe(SAND);
  });

  it('water finds its level', () => {
    const w = emptyWorld(3);
    for (let i = 0; i < GW * 2; i++) put(w, at(i % 10, 50 + Math.floor(i / 10)), WATER);
    run(w, 1200);
    expect(count(w, WATER)).toBe(GW * 2);
    for (let i = 0; i < GW * (GH - 3); i++) expect(w.cells[i]).toBe(EMPTY);
  });

  it('sand sinks through water', () => {
    const w = emptyWorld(1);
    for (let y = 100; y < GH; y++) for (let x = 0; x < GW; x++) put(w, at(x, y), WATER);
    put(w, at(40, 99), SAND);
    run(w, 60);
    expect(w.cells.lastIndexOf(SAND)).toBeGreaterThanOrEqual(GW * (GH - 1));
  });

  it('lava and water make rock and steam, and the steam clears', () => {
    const w = emptyWorld(1);
    for (const x of [39, 42]) put(w, at(x, GH - 1), ROCK);
    put(w, at(40, GH - 1), LAVA);
    put(w, at(41, GH - 1), WATER);
    run(w, 3);
    expect(count(w, ROCK)).toBe(3);
    expect(count(w, STEAM)).toBe(1);
    run(w, 200);
    expect(count(w, STEAM)).toBe(0);
  });

  it('fire spreads along wood and burns out; water stops it', () => {
    const w = emptyWorld(1);
    for (let x = 10; x < 60; x++) put(w, at(x, 60), WOOD);
    put(w, at(10, 59), FIRE);
    put(w, at(11, 59), FIRE);
    run(w, 4000);
    expect(count(w, WOOD)).toBeLessThan(50);
    expect(count(w, FIRE)).toBe(0);
    const v = emptyWorld(1);
    for (const x of [4, 7]) put(v, at(x, GH - 1), ROCK);
    put(v, at(5, GH - 1), FIRE);
    put(v, at(6, GH - 1), WATER);
    step(v);
    expect(count(v, FIRE)).toBe(0);
  });

  it('digging only removes dirt and planks, and counts it', () => {
    const w = emptyWorld(1);
    w.cells.fill(DIRT);
    w.cells[at(20, 20)] = ROCK;
    const n = dig(w, 10, 20, 30, 20);
    expect(n).toBe(count(w, EMPTY));
    expect(w.cells[at(20, 20)]).toBe(ROCK);
    expect(dig(w, 10, 20, 30, 20)).toBe(0);
    expect(w.spent).toBe(n);
  });

  it('planks stop at the ink limit and can be taken back', () => {
    const w = emptyWorld(1);
    draw(w, 5, 50, 85, 50, 40);
    expect(w.ink).toBe(40);
    expect(count(w, PLANK)).toBe(40);
    dig(w, 5, 50, 85, 50);
    expect(w.ink).toBe(0);
    expect(w.spent).toBe(40);
  });

  it('a plant drinks, grows to flower, and dies if it burns first', () => {
    const w = emptyWorld(1);
    expect(sow(w, 40, 50)).toBe(true);
    const p = w.plants[0]!;
    expect(p.y).toBe(GH - 1);
    for (let i = 0; i < 180; i++) put(w, at(i % GW, GH - 3 - Math.floor(i / GW)), WATER);
    w.cells[at(p.x, p.y)] = PLANT;
    run(w, 1500);
    expect(bloomed(p)).toBe(true);
    const v = makeWorld(9);
    const q = v.plants[0]!;
    put(v, at(q.x, q.y), FIRE);
    step(v);
    expect(lost(v)).toBe(true);
  });
});

describe('sandfall progress and sandbox', () => {
  it('opens the first level of each world, then in order', () => {
    const p = newProgress();
    expect([0, 1, 8, 9].map((i) => unlocked(p, i))).toEqual([true, false, true, false]);
    p.stars[8] = 2;
    expect(unlocked(p, 9)).toBe(true);
  });

  it('keeps the sandbox, and ignores a damaged one', () => {
    const w = emptyWorld(1);
    put(w, at(4, 4), PLANK);
    sow(w, 30, 30);
    const back = unpack(JSON.parse(JSON.stringify(pack(w))))!;
    expect([...back.cells]).toEqual([...w.cells]);
    expect(back.plants).toEqual(w.plants);
    for (const bad of [null, {}, { cells: '00', plants: [] }, { cells: 'z'.repeat(GW * GH), plants: [] }, { cells: '0'.repeat(GW * GH) }]) expect(unpack(bad)).toBeNull();
  });

  it('is the same every time', () => {
    const go = () => {
      const w = makeWorld(0);
      for (const s of solution(0)) apply(w, s, 0);
      run(w, 60);
      return [...w.cells].join('');
    };
    expect(go()).toBe(go());
  });
});
