import { describe, expect, it } from 'vitest';
import { LEGS, makeLeg, MIN_BIRDS, newCareer, newFlight, settle, START_BIRDS, step, STRIKE_R } from './logic';

const fly = (n: number, count = 60, steerFn?: (f: ReturnType<typeof newFlight>) => void) => {
  const f = newFlight(makeLeg(n, 'normal'), count, 7);
  while (!f.over && f.t < 400) {
    steerFn?.(f);
    step(f, 1 / 30, 'normal');
  }
  return f;
};

describe('Murmur', () => {
  it('legs are fixed and get longer', () => {
    expect(makeLeg(4, 'normal').rocks).toEqual(makeLeg(4, 'normal').rocks);
    expect(makeLeg(LEGS - 1, 'normal').length).toBeGreaterThan(makeLeg(0, 'normal').length);
  });

  it('the flock holds together and steers itself around rocks on the first leg', () => {
    const f = fly(0);
    expect(f.over).toBe('won');
    expect(f.birds.length).toBeGreaterThan(START_BIRDS * 0.8);
    const xs = f.birds.map((b) => b.x);
    expect(Math.max(...xs) - Math.min(...xs)).toBeLessThan(160);
  });

  it('flying past lone starlings gathers them in', () => {
    const f = newFlight(makeLeg(0, 'normal'), 20, 1);
    const l = f.leg.loners[0]!;
    f.birds[0]!.x = l.x;
    f.birds[0]!.y = l.y;
    step(f, 0.001, 'normal');
    expect(f.joined).toBeGreaterThanOrEqual(1);
    expect(f.birds).toHaveLength(20 + f.joined);
  });

  it('a lightning strike takes birds inside its ring', () => {
    const f = newFlight(makeLeg(0, 'normal'), 30, 2);
    const b = f.birds[0]!;
    f.strikes.push({ x: b.x, y: b.y, t: 0.01 });
    const before = f.birds.length;
    step(f, 1 / 30, 'normal');
    expect(f.birds.length).toBeLessThan(before);
    expect(STRIKE_R).toBeGreaterThan(0);
  });

  it('a hawk confused by a dense flock gives up', () => {
    const f = newFlight(makeLeg(1, 'normal'), 60, 3);
    const c = f.birds[0]!;
    f.hawks.push({ x: c.x, y: c.y, vx: 0, vy: 0, mode: 'hunt', t: 0, target: 0 });
    for (const b of f.birds.slice(1, 12)) {
      b.x = c.x + (Math.random() - 0.5) * 10;
      b.y = c.y + (Math.random() - 0.5) * 10;
    }
    expect(step(f, 1 / 60, 'normal')).toContain('confused');
  });

  it('too few birds ends the leg; finishing carries the flock to the next leg', () => {
    const f = fly(0, MIN_BIRDS - 1);
    expect(f.over).toBe('lost');
    const c = newCareer();
    const g = fly(0);
    settle(c, g);
    expect(c.leg).toBe(1);
    expect(c.birds).toBe(g.birds.length);
    settle(c, f); // a lost leg keeps your place
    expect(c.leg).toBe(1);
  });
});
