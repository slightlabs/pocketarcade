import { describe, expect, it } from 'vitest';
import {
  aiDrive, bendAhead, buyPart, CARS, createSeason, finishRace, LAPS, makeTrack, order, PART_COST, POINTS, PRIZE, ptX, ptY,
  RACES, results, ROAD, score, standings, startRace, STEP, stepCar, stepRace, WORLD,
} from './logic';

describe('Dust Rally', () => {
  it('builds eight closed, evenly spaced tracks inside the world', () => {
    for (let i = 0; i < RACES; i++) {
      const t = makeTrack(i);
      expect(t.n).toBeGreaterThan(250);
      for (let k = 0; k < t.n; k++) {
        const x = ptX(t, k);
        const y = ptY(t, k);
        expect(x).toBeGreaterThan(ROAD);
        expect(x).toBeLessThan(WORLD - ROAD);
        expect(Math.hypot(ptX(t, k + 1) - x, ptY(t, k + 1) - y)).toBeLessThan(STEP * 1.6);
      }
      expect(makeTrack(i).pts).toEqual(t.pts);
    }
    expect(makeTrack(0).theme).not.toBe(makeTrack(4).theme);
  });

  it('measures bends', () => {
    const t = makeTrack(0);
    let max = 0;
    for (let i = 0; i < t.n; i++) max = Math.max(max, bendAhead(t, i));
    expect(max).toBeGreaterThan(0.4);
  });

  it('cars wait for the countdown, then accelerate', () => {
    const s = createSeason(1);
    const r = startRace(s);
    const me = r.cars[0]!;
    const x = me.x;
    stepRace(s, r, { steer: 0, throttle: 1, brake: false, boost: false }, 1);
    expect(me.x).toBe(x);
    for (let i = 0; i < 300; i++) stepRace(s, r, { steer: 0, throttle: 1, brake: false, boost: false }, 1 / 60);
    expect(Math.hypot(me.vx, me.vy)).toBeGreaterThan(50);
  });

  it('off the road is slower, and nitro is faster', () => {
    const top = (off: boolean, boost: boolean) => {
      const s = createSeason(2);
      const r = startRace(s);
      r.countdown = 0;
      const c = r.cars[0]!;
      let v = 0;
      for (let i = 0; i < 300; i++) {
        if (off) {
          c.x = 20;
          c.y = 20;
        }
        c.nitro = 1;
        stepCar(s, r, c, { steer: 0, throttle: 1, brake: false, boost }, 1 / 60);
        v = Math.max(v, Math.hypot(c.vx, c.vy));
      }
      return v;
    };
    expect(top(true, false)).toBeLessThan(top(false, false));
    expect(top(false, true)).toBeGreaterThan(top(false, false));
  });

  it('turning at speed makes the car slide (drift)', () => {
    const s = createSeason(3);
    const r = startRace(s);
    const c = r.cars[0]!;
    c.vx = Math.cos(c.a) * 280;
    c.vy = Math.sin(c.a) * 280;
    for (let i = 0; i < 20; i++) stepCar(s, r, c, { steer: 1, throttle: 1, brake: false, boost: false }, 1 / 60);
    expect(c.drift).toBeGreaterThan(20);
  });

  it('a rival-driven car finishes the laps and the race ranks everyone', () => {
    const s = createSeason(4);
    const r = startRace(s);
    const me = r.cars[0]!;
    me.skill = 1;
    for (let i = 0; i < 60 * 300 && !me.done; i++) stepRace(s, r, aiDrive(r, me), 1 / 60);
    expect(me.done).toBe(true);
    expect(me.lap).toBe(LAPS);
    const res = results(r);
    expect(new Set(res).size).toBe(CARS);
    expect(order(r)).toHaveLength(CARS);
    const pos = finishRace(s, r);
    expect(s.points[0]).toBe(POINTS[pos]);
    expect(s.money).toBe(PRIZE[pos]);
    expect(s.race).toBe(1);
  });

  it('parts cost money and cap at three', () => {
    const s = createSeason(5);
    expect(buyPart(s, 'engine')).toBe(false);
    s.money = 10000;
    for (let i = 0; i < 4; i++) buyPart(s, 'engine');
    expect(s.parts.engine).toBe(3);
    expect(s.money).toBe(10000 - PART_COST.reduce((a, b) => a + b, 0));
  });

  it('the season ends after eight races; the champion scores a bonus', () => {
    const s = createSeason(6);
    s.race = RACES - 1;
    const r = startRace(s);
    r.finished = [0, 1, 2, 3, 4, 5];
    r.cars.forEach((c) => (c.done = true));
    finishRace(s, r);
    expect(s.phase).toBe('done');
    expect(standings(s)[0]).toBe(0);
    expect(score(s)).toBeGreaterThan(4000);
  });
});
