import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import { clock, danceAngle, dayDances, DAY_COUNT, daySeed, nectar, place, starsFor, sunAzimuth, waggleSeconds } from './logic';

describe('waggle', () => {
  it('the sun crosses from east through south to west', () => {
    expect(sunAzimuth(0)).toBe(90);
    expect(sunAzimuth(0.5)).toBe(180);
    expect(sunAzimuth(1)).toBe(270);
    expect(clock(0.5)).toBe('12:00');
  });

  it('dancing straight up means fly towards the sun', () => {
    expect(danceAngle({ bearing: 180, t: 0.5 })).toBe(0);
    // Flowers east at noon: 90° to the left of the sun, so the run points left.
    expect(danceAngle({ bearing: 90, t: 0.5 })).toBe(-90);
    // The same flowers at dawn lie straight towards the sun.
    expect(danceAngle({ bearing: 90, t: 0 })).toBe(0);
    expect(danceAngle({ bearing: 0, t: 0.5 })).toBe(-180);
  });

  it('longer runs for farther flowers', () => {
    expect(waggleSeconds(1000)).toBeCloseTo(1);
  });

  it('nectar: full on the patch, nothing far away', () => {
    const d = { bearing: 90, dist: 500, rich: 2, t: 0.2 };
    const p = place(90, 500);
    expect(p.x).toBeCloseTo(500);
    expect(p.y).toBeCloseTo(0);
    expect(nectar(d, 500, 0)).toBe(20);
    expect(nectar(d, 520, 60)).toBe(20);
    expect(nectar(d, -500, 0)).toBe(0);
    expect(nectar(d, 500, 360)).toBeGreaterThan(0);
  });

  it('days are fixed by seed and run morning to evening', () => {
    for (let n = 0; n < DAY_COUNT; n++) {
      const a = dayDances(createRng(daySeed(n)));
      expect(dayDances(createRng(daySeed(n)))).toEqual(a);
      for (let i = 1; i < a.length; i++) expect(a[i]!.t).toBeGreaterThan(a[i - 1]!.t);
      for (const d of a) expect(d.dist).toBeLessThanOrEqual(1500);
    }
  });

  it('stars from the share of nectar', () => {
    expect(starsFor(90, 100)).toBe(3);
    expect(starsFor(72, 100)).toBe(2);
    expect(starsFor(40, 100)).toBe(0);
  });
});
