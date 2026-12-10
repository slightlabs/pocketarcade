import { describe, expect, it } from 'vitest';
import { build, canRun, finished, FLIGHT_COUNT, flightAt, gateOpen, leastWater, moveBoat, PARS, runPaddle, starsFor, type Flight } from './logic';

const one = (): Flight => ({ ...build('L', [['bottom', 'top']]), par: 0 });

describe('lockflight', () => {
  it('a lock fills from the reservoir and empties downhill', () => {
    const f = one();
    let s = f.start;
    expect(gateOpen(f, s, 1)).toBe(true); // empty lock: level with the bottom pound
    expect(gateOpen(f, s, 0)).toBe(false);
    s = moveBoat(f, s, 0, -1)!;
    expect(s.boats[0]!.at).toBe(1);
    s = runPaddle(f, s, 0)!;
    expect(s.water[1]).toBe(1);
    expect(s.used).toBe(1);
    expect(gateOpen(f, s, 0)).toBe(true);
    s = moveBoat(f, s, 0, -1)!;
    expect(finished(s)).toBe(true);
  });

  it('water into a full lock spills over the weir', () => {
    const f = { ...build('F', []), par: 0 };
    const s = runPaddle(f, f.start, 0)!;
    expect(s.spilt).toBe(1);
    expect(s.used).toBe(1);
  });

  it('a lock holds one boat, and a pound with a boat in it is never drained dry', () => {
    const f = { ...build('L1', [[2, 'top'], [1, 'bottom']]), par: 0 };
    expect(moveBoat(f, f.start, 0, -1)).toBeNull();
    expect(canRun(f, f.start, 2)).toBe(false);
  });

  it('a staircase passes water down from lock to lock without drawing more', () => {
    const f = { ...build('FL', []), par: 0 };
    const s = runPaddle(f, f.start, 1)!;
    expect(s.water.slice(1, 3)).toEqual([0, 1]);
    expect(s.used).toBe(0);
  });

  it('every flight can be worked, in its stored par', () => {
    for (let k = 0; k < FLIGHT_COUNT; k++) {
      const f = flightAt(k);
      expect(leastWater(f), `flight ${k + 1}`).toBe(PARS[k]);
      expect(finished(f.start)).toBe(false);
    }
  });

  it('stars from water against par', () => {
    expect(starsFor(3, 3)).toBe(3);
    expect(starsFor(5, 3)).toBe(2);
    expect(starsFor(6, 3)).toBe(1);
  });
});
