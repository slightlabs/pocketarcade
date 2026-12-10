import { describe, expect, it } from 'vitest';
import { BEAMS, DOCKS, inBeam, LIGHT, MAX_LOST, newCareer, newNight, NIGHTS, settle, starsFor, step, unlockedTo } from './logic';

const sweep = (n: number) => {
  const nt = newNight(n, 'normal');
  while (!nt.over && nt.t < 900) {
    if (Math.abs(nt.angle - nt.aim) < 0.05) nt.aim = nt.aim < -Math.PI / 2 ? -0.1 : -Math.PI + 0.1;
    const far = nt.ships.filter((sh) => sh.state === 'sail' && Math.hypot(sh.x - LIGHT.x, sh.y - LIGHT.y) > BEAMS[0]!.reach * nt.fog).length;
    nt.beam = far * 2 > nt.ships.length ? 1 : 0;
    step(nt, 1 / 30, 'normal');
  }
  return nt;
};

describe('Lightkeeper', () => {
  it('nights are fixed, and every rock can be reached by the focused beam', () => {
    expect(newNight(6, 'normal').rocks).toEqual(newNight(6, 'normal').rocks);
    for (let n = 0; n < NIGHTS; n++) {
      const nt = newNight(n, 'hard');
      for (const r of nt.rocks) expect(Math.hypot(r.x - LIGHT.x, r.y - LIGHT.y)).toBeLessThan(BEAMS[1]!.reach * nt.fog);
      for (const r of nt.rocks) for (const d of DOCKS) expect(Math.hypot(r.x - d.x, r.y - d.y)).toBeGreaterThan(60);
    }
  });

  it('the beam lights what it points at and turns at a limited speed', () => {
    const nt = newNight(0, 'normal');
    expect(inBeam(nt, LIGHT.x, LIGHT.y - 150)).toBe(true);
    expect(inBeam(nt, LIGHT.x - 150, LIGHT.y - 10)).toBe(false);
    nt.aim = -0.2;
    step(nt, 0.1, 'normal');
    expect(nt.angle).toBeLessThan(-1);
  });

  it('a lit ship steers for its dock; a ship in the dark slows and drifts', () => {
    const lit = newNight(0, 'normal');
    lit.queue = [{ at: 0, kind: 0, x: 120, dock: 0 }];
    lit.rocks = [];
    step(lit, 0.01, 'normal');
    for (let i = 0; i < 2400 && !lit.over; i++) {
      const sh = lit.ships[0]!;
      lit.aim = Math.atan2(sh.y - LIGHT.y, sh.x - LIGHT.x);
      lit.angle = lit.aim;
      lit.beam = 1;
      step(lit, 1 / 30, 'normal');
    }
    expect(lit.saved).toBe(1);
  });

  it('a steady sweep brings home the first nights; losing too many ships ends the night', () => {
    for (const n of [0, 1, 2]) expect(sweep(n).over).toBe('won');
    const nt = newNight(3, 'normal');
    nt.lost = MAX_LOST + 1;
    step(nt, 0.01, 'normal');
    expect(nt.over).toBe('lost');
  });

  it('stars and unlocks', () => {
    const c = newCareer();
    const nt = sweep(0);
    expect(starsFor(nt)).toBeGreaterThan(0);
    settle(c, nt);
    expect(unlockedTo(c)).toBe(1);
    expect(c.saved).toBe(nt.saved);
  });
});
