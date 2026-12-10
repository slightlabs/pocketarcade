import { describe, expect, it } from 'vitest';
import { advance, bodyPos, boost, fly, generate, LEVELS, newProgress, newShot, PAD, preview, starsFor, unlocked, type Level } from './logic';

describe('Starsling', () => {
  it('every level is flown by its own launch: beacon reached with every crystal', () => {
    for (const diff of ['easy', 'normal', 'hard'] as const)
      for (let i = 0; i < LEVELS; i += 3) {
        const lv = generate(i, diff);
        expect(lv.bodies.length, `${diff} ${i}`).toBeGreaterThan(0);
        const s = fly(lv, lv.angle, lv.power);
        expect(s.state, `${diff} ${i}`).toBe('home');
        expect(s.got.every(Boolean)).toBe(true);
      }
  }, 120000);

  it('the found launch is not knife-edge: a nudged aim still arrives', () => {
    const lv = generate(12, 'normal');
    const ok = [0.009, -0.009].filter((d) => fly(lv, lv.angle + d, lv.power).state === 'home').length;
    expect(ok).toBeGreaterThanOrEqual(1);
  });

  it('sectors add moons, black holes and rocks, then wormholes', () => {
    expect(generate(0, 'normal').bodies.every((b) => b.kind === 'planet')).toBe(true);
    expect(generate(12, 'normal').bodies.some((b) => b.kind === 'moon')).toBe(true);
    const third = generate(24, 'normal').bodies;
    expect(third.some((b) => b.kind === 'hole') || third.some((b) => b.kind === 'rock')).toBe(true);
    expect(generate(34, 'normal').worms.length).toBe(1);
  });

  it('gravity bends a shot, planets crash it, and space loses it', () => {
    const lv: Level = {
      bodies: [{ x: 230, y: 300, r: 20, m: 1, kind: 'planet', hue: 0, ring: false, parent: -1, orbit: 0, phase: 0, speed: 0 }],
      worms: [],
      beacon: { x: -999, y: -999, r: 10 },
      crystals: [],
      angle: 0,
      power: 0,
    };
    const pts = preview(lv, -Math.PI / 2, 0.8, 1);
    expect(pts[pts.length - 1]!.x).toBeGreaterThan(PAD.x + 2); // pulled toward the planet
    const crash = fly(lv, Math.atan2(300 - PAD.y, 230 - PAD.x), 0.6);
    expect(crash.state).toBe('crash');
    expect(fly(lv, Math.PI, 1).state).toBe('lost');
  });

  it('moons orbit; wormholes carry you across; boosts speed you up', () => {
    const lv = generate(15, 'normal');
    const mi = lv.bodies.findIndex((b) => b.kind === 'moon');
    expect(bodyPos(lv, mi, 0)).not.toEqual(bodyPos(lv, mi, 1));
    const w: Level = { bodies: [], worms: [{ ax: 180, ay: 480, bx: 60, by: 100 }], beacon: { x: -999, y: -999, r: 5 }, crystals: [], angle: 0, power: 0 };
    const s = newShot(w, -Math.PI / 2, 0.5, 1);
    let warped = false;
    for (let k = 0; k < 120 && !warped; k++) warped = advance(w, s) === 'warp';
    expect(warped).toBe(true);
    expect(s.y).toBeLessThan(150);
    const v = Math.hypot(s.vx, s.vy);
    expect(boost(s)).toBe(true);
    expect(Math.hypot(s.vx, s.vy)).toBeGreaterThan(v);
    expect(boost(s)).toBe(false);
  });

  it('stars and unlocking', () => {
    expect(starsFor(3, 3)).toBe(3);
    expect(starsFor(1, 3)).toBe(2);
    expect(starsFor(0, 3)).toBe(1);
    const p = newProgress();
    expect(unlocked(p, 1)).toBe(false);
    p.stars[0] = 1;
    expect(unlocked(p, 1)).toBe(true);
  });
});
