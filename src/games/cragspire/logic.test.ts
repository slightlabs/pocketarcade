import { describe, expect, it } from 'vitest';
import { buy, COLS, createRun, generate, JUMP_V, ROWS, spawnAt, step, T, TS, type Input, type Run } from './logic';

const idle: Input = { dir: 0, jump: false, jumpHeld: false, dash: false };
const clear = (r: Run) => {
  for (let row = 1; row < 20; row++) for (let c = 1; c < COLS - 1; c++) r.world.tiles[row * COLS + c] = T.Empty;
  r.world.bats = [];
};

/** Can the basic jump get from one route platform to the next (or higher)? Tries each takeoff and a few steers. */
function canReach(r: Run, from: [number, number, number], to: [number, number, number]) {
  const orig = r.world.tiles.slice();
  for (let c = from[1]; c <= from[2]; c++)
    for (const off of [0, -10, 10])
      for (const d1 of [-1, 0, 1])
        for (const d2 of [-1, 0, 1])
          for (const wait of [0, 0.12]) {
            r.world.tiles.set(orig);
            r.crumble.clear();
            r.p = spawnAt(from[0] + 1);
            r.p.x = c * TS + TS / 2 + off;
            r.hearts = 99;
            let t = 0;
            let jumped = false;
            for (let f = 0; f < 150; f++) {
              t += 1 / 60;
              const jump = !jumped && t >= wait;
              if (jump) jumped = true;
              step(r, 1 / 60, { dir: t < 0.3 ? d1 : d2, jump, jumpHeld: t < 0.5, dash: false });
              if (jumped && r.p.ground && t > 0.1) break;
            }
            if (Math.round(r.p.y / TS) >= to[0] + 1 && r.p.ground) return true;
          }
  return false;
}

describe('Cragspire', () => {
  it('every step of the route can be climbed with the basic jump', () => {
    for (const [diff, seed] of [['easy', 2], ['normal', 1], ['hard', 3], ['hard', 9]] as const) {
      const r = createRun(seed, diff);
      r.world.bats = [];
      const path = r.world.path;
      expect(path[path.length - 1]![0]).toBeGreaterThan(ROWS - 12);
      for (let i = 1; i < path.length; i++) expect(canReach(r, path[i - 1]!, path[i]!), `${diff} ${seed} step ${i}`).toBe(true);
    }
  }, 60000);

  it('the spire is deterministic, walled, and has a campfire every 50 m plus the summit', () => {
    const a = generate(5, 'normal');
    expect(Array.from(a.tiles)).toEqual(Array.from(generate(5, 'normal').tiles));
    for (let r = 0; r < ROWS; r++) {
      expect(a.tiles[r * COLS]).toBe(T.Rock);
      expect(a.tiles[r * COLS + COLS - 1]).toBe(T.Rock);
    }
    a.camps.slice(0, -1).forEach((c, i) => expect(c - (i + 1) * 50).toBeGreaterThanOrEqual(0));
    a.camps.slice(0, -1).forEach((c, i) => expect(c - (i + 1) * 50).toBeLessThanOrEqual(3));
    expect(a.camps).toHaveLength(16);
    expect(a.gems.size).toBeGreaterThan(100);
  });

  it('jumping rises about four tiles and gravity brings you back', () => {
    const r = createRun(1, 'normal');
    clear(r);
    let peak = 0;
    step(r, 1 / 60, { ...idle, jump: true, jumpHeld: true });
    for (let f = 0; f < 120; f++) {
      step(r, 1 / 60, { ...idle, jumpHeld: true });
      peak = Math.max(peak, r.p.y);
    }
    expect(peak / TS - 1).toBeGreaterThan(4);
    expect(peak / TS - 1).toBeLessThan(5);
    expect(r.p.ground).toBe(true);
    expect(JUMP_V).toBeGreaterThan(0);
  });

  it('a double jump works only once bought', () => {
    const r = createRun(1, 'normal');
    clear(r);
    const air = () => {
      r.p = spawnAt(1);
      step(r, 1 / 60, idle);
      step(r, 1 / 60, { ...idle, jump: true, jumpHeld: true });
      for (let f = 0; f < 20; f++) step(r, 1 / 60, { ...idle, jumpHeld: true });
      const vy = r.p.vy;
      step(r, 1 / 60, { ...idle, jump: true, jumpHeld: true });
      return r.p.vy > vy + 100;
    };
    expect(air()).toBe(false);
    r.gems = 100;
    expect(buy(r, 'double')).toBe(true);
    expect(r.gems).toBe(60);
    expect(buy(r, 'double')).toBe(false);
    expect(air()).toBe(true);
  });

  it('spikes cost a heart; losing them all sends you back to the campfire with gems kept', () => {
    const r = createRun(1, 'normal');
    r.world.tiles[1 * COLS + 5] = T.Spike;
    r.camp = 1;
    r.gems = 7;
    r.p = spawnAt(1);
    r.p.x = 5 * TS + 15;
    const ev = step(r, 1 / 60, idle);
    expect(ev).toContain('hurt');
    expect(r.hearts).toBe(2);
    r.hearts = 1;
    r.p.hurtT = 0;
    r.p = spawnAt(1);
    r.p.x = 5 * TS + 15;
    expect(step(r, 1 / 60, idle)).toContain('die');
    expect(r.hearts).toBe(3);
    expect(r.deaths).toBe(1);
    expect(r.gems).toBe(7);
  });

  it('reaching a campfire saves your place; the last one is the summit', () => {
    const r = createRun(4, 'normal');
    const camp = r.world.camps[0]!;
    r.p = spawnAt(camp);
    r.p.x = (r.world.path.find((q) => q[0] === camp - 1)![1] + 0.5) * TS;
    expect(step(r, 1 / 60, idle)).toContain('camp');
    expect(r.camp).toBe(camp);
    const top = r.world.camps[r.world.camps.length - 1]!;
    r.p = spawnAt(top);
    r.p.x = (r.world.path[r.world.path.length - 1]![1] + 0.5) * TS;
    expect(step(r, 1 / 60, idle)).toContain('win');
    expect(r.won).toBe(true);
  });

  it('gems are collected once; extra hearts get dearer', () => {
    const r = createRun(1, 'normal');
    r.world.gems.add(1 * COLS + 6);
    r.p = spawnAt(1);
    r.p.x = 6 * TS + 15;
    expect(step(r, 1 / 60, idle)).toContain('gem');
    expect(step(r, 1 / 60, idle)).not.toContain('gem');
    r.gems = 500;
    expect(buy(r, 'heart')).toBe(true);
    expect(buy(r, 'heart')).toBe(true);
    expect(r.gems).toBe(500 - 50 - 80);
    expect(r.skills.hearts).toBe(5);
  });
});
