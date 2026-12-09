import { describe, expect, it } from 'vitest';
import { aiAim, buy, createDuel, drive, DUELS, fire, makeGround, nextDuel, step, surface, toShop, trace, W, type Duel } from './logic';

const land = (d: Duel) => {
  const ev = [];
  for (let i = 0; i < 3000 && d.phase === 'fly'; i++) ev.push(...step(d, 1 / 60));
  return ev;
};
const flat = (d: Duel, y = 500) => {
  d.ground = Array(W).fill(y);
  d.tanks.forEach((t) => (t.y = y));
  d.wind = 0;
};

describe('Cannon Crest', () => {
  it('sets up two tanks on the ground with wind', () => {
    const d = createDuel(3, 'normal');
    expect(d.ground).toHaveLength(W);
    expect(d.tanks[0].y).toBe(surface(d, d.tanks[0].x));
    expect(d.tanks[0].x).toBeLessThan(d.tanks[1].x);
    expect(makeGround({ seed: 1 }, 0)).toEqual(makeGround({ seed: 1 }, 0));
  });

  it('a shell flies, lands, carves a crater and passes the turn', () => {
    const d = createDuel(3, 'normal');
    flat(d);
    d.tanks[0].angle = -Math.PI / 4;
    d.tanks[0].power = 0.5;
    expect(fire(d)).toBe(true);
    expect(fire(d)).toBe(false);
    const ev = land(d);
    expect(ev.some((e) => e.t === 'boom')).toBe(true);
    expect(Math.max(...d.ground)).toBeGreaterThan(500);
    expect(d.turn).toBe(1);
    expect(d.phase).toBe('aim');
  });

  it('a direct hit damages the rival; heavy shells hit harder', () => {
    const hitWith = (w: 'shell' | 'heavy') => {
      const d = createDuel(3, 'normal');
      flat(d);
      d.tanks[1].x = d.tanks[0].x + 60;
      d.weapon = w;
      // Find an aim that lands on the rival.
      let best = { a: -1, p: 0.5, dist: 1e9 };
      for (let a = -1.5; a < -0.2; a += 0.02)
        for (let p = 0.2; p <= 1; p += 0.01) {
          const [x] = trace(d, d.tanks[0], a, p);
          if (Math.abs(x - d.tanks[1].x) < best.dist) best = { a, p, dist: Math.abs(x - d.tanks[1].x) };
        }
      d.tanks[0].angle = best.a;
      d.tanks[0].power = best.p;
      const hp = d.tanks[1].hp;
      fire(d);
      land(d);
      return hp - d.tanks[1].hp;
    };
    const shell = hitWith('shell');
    expect(shell).toBeGreaterThan(10);
    expect(hitWith('heavy')).toBeGreaterThan(shell);
  });

  it('special ammo is spent, and triple fires three shells', () => {
    const d = createDuel(3, 'normal');
    d.weapon = 'triple';
    fire(d);
    expect(d.shells).toHaveLength(3);
    expect(d.ammo.triple).toBe(1);
    land(d);
    d.turn = 0;
    d.phase = 'aim';
    d.ammo.cluster = 0;
    d.weapon = 'cluster';
    expect(fire(d)).toBe(false);
  });

  it('cluster bombs split into bomblets on impact', () => {
    const d = createDuel(3, 'normal');
    flat(d);
    d.weapon = 'cluster';
    d.tanks[0].angle = -1;
    d.tanks[0].power = 0.4;
    fire(d);
    const ev = land(d);
    expect(ev.filter((e) => e.t === 'split')).toHaveLength(1);
    expect(ev.filter((e) => e.t === 'boom').length).toBeGreaterThanOrEqual(5);
  });

  it('wind pushes shells downwind', () => {
    const d = createDuel(3, 'normal');
    flat(d);
    d.wind = 0;
    const still = trace(d, d.tanks[0], -1, 0.5)[0];
    d.wind = 60;
    expect(trace(d, d.tanks[0], -1, 0.5)[0]).toBeGreaterThan(still);
  });

  it('driving uses fuel and stops when empty', () => {
    const d = createDuel(3, 'normal');
    flat(d);
    const x = d.tanks[0].x;
    expect(drive(d, 1, 10)).toBe(true);
    expect(d.tanks[0].x).toBe(x + 10);
    expect(d.tanks[0].fuel).toBe(40);
    d.tanks[0].fuel = 0;
    expect(drive(d, 1, 10)).toBe(false);
  });

  it('the rival finds a shot that lands near you', () => {
    const d = createDuel(3, 'hard');
    flat(d);
    d.duel = 11;
    d.turn = 1;
    aiAim(d);
    const [x] = trace(d, d.tanks[1], d.tanks[1].angle, d.tanks[1].power);
    expect(Math.abs(x - d.tanks[0].x)).toBeLessThan(90);
  });

  it('winning pays coins, the armoury sells kit, and the next duel begins', () => {
    const d = createDuel(3, 'normal');
    d.tanks[1].hp = 0;
    d.phase = 'fly';
    land(d);
    expect(d.phase).toBe('won');
    expect(d.coins).toBeGreaterThan(0);
    toShop(d);
    d.coins = 1000;
    expect(buy(d, 'heavy')).toBe(true);
    expect(d.ammo.heavy).toBe(3);
    expect(buy(d, 'armor')).toBe(true);
    nextDuel(d);
    expect(d.duel).toBe(1);
    expect(d.phase).toBe('aim');
  });

  it('losing your tank ends the campaign; the last duel wins it', () => {
    const d = createDuel(3, 'normal');
    d.tanks[0].hp = 0;
    d.phase = 'fly';
    land(d);
    expect(d.phase).toBe('lost');
    const w = createDuel(3, 'normal');
    w.duel = DUELS - 1;
    w.tanks[1].hp = 0;
    w.phase = 'fly';
    land(w);
    expect(w.phase).toBe('done');
  });
});
