import { describe, expect, it } from 'vitest';
import { ANCHOR, DAY, DAYS, makeDay, MAX_L, MIN_L, newCareer, newRun, starsFor, step, unlockedTo, windAt, type Run } from './logic';

const calm = (W: number): Run => {
  const r = newRun(0);
  r.day.events = [];
  r.day.wobble = 0;
  r.day.base = W;
  return r;
};
const fly = (r: Run, secs: number, line: -1 | 0 | 1, steer = 0) => {
  for (let k = 0; k < secs * 60 && !r.over; k++) step(r, { line, steer }, 1 / 60);
};
const angle = (r: Run) => Math.atan2(ANCHOR.y - r.y, r.x - ANCHOR.x);

describe('Kiteline', () => {
  it('a steady breeze holds the kite aloft downwind of you', () => {
    const r = calm(1);
    fly(r, 15, 1);
    expect(r.kites).toBe(3);
    expect(ANCHOR.y - r.y).toBeGreaterThan(100);
    expect(r.x).toBeGreaterThan(ANCHOR.x);
  });

  it('a dead calm drops the kite unless you reel in', () => {
    const r = calm(0.5);
    fly(r, 10, 1);
    expect(r.lostWhy).toBe('crash');
    const r2 = calm(0.5);
    r2.L = MAX_L; // plenty of line to work with
    fly(r2, 3, -1);
    expect(r2.kites).toBe(3);
    expect(r2.L).toBeLessThan(MAX_L);
  });

  it('a strong wind on a locked spool snaps the line; giving line saves it', () => {
    const r = calm(1.6);
    fly(r, 20, 0);
    expect(r.lostWhy).toBe('snap');
    const r2 = calm(1.6);
    fly(r2, 3, 1);
    expect(r2.kites).toBe(3);
    expect(r2.L).toBeGreaterThan(160);
  });

  it('steering moves the kite across the wind', () => {
    const a = calm(1);
    fly(a, 8, 1);
    const b = calm(1);
    fly(b, 8, 1);
    fly(a, 4, 1, 1);
    fly(b, 4, 1, -1);
    expect(angle(a)).toBeLessThan(angle(b) - 0.3);
  });

  it('reeling hard while climbing does not fling the kite over your head into the ground', () => {
    const r = calm(1);
    fly(r, 6, 1);
    fly(r, 6, -1, -0.6);
    fly(r, 4, 0, -1);
    expect(r.kites).toBe(3);
    expect(angle(r)).toBeLessThan(Math.PI / 2 + 0.2);
  });

  it('reeling never goes below the shortest line', () => {
    const r = calm(1);
    fly(r, 12, -1);
    expect(r.L).toBe(MIN_L);
  });

  it('days get gustier and windAt eases between events', () => {
    expect(makeDay(DAYS - 1).events.length).toBeGreaterThan(makeDay(0).events.length);
    const d = makeDay(3);
    for (let t = 0; t < DAY; t += 0.25) expect(Math.abs(windAt(d, t + 0.05) - windAt(d, t))).toBeLessThan(0.2);
  });

  it('a day ends on time; stars follow ribbons over target', () => {
    const r = calm(1);
    r.ribbons = r.day.target;
    r.t = DAY - 0.01;
    fly(r, 1, 1);
    expect(r.over).toBe('done');
    expect(starsFor(r)).toBe(1);
    r.ribbons = Math.ceil(r.day.target * 1.5);
    expect(starsFor(r)).toBe(3);
    const c = newCareer();
    c.stars[0] = 1;
    expect(unlockedTo(c)).toBe(1);
  });
});
