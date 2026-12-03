import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import {
  angleDiff,
  createGlowState,
  GOLD_TTL,
  GROW_PER_ORB,
  H,
  POINTS_PER_GOLD,
  POINTS_PER_ORB,
  setTarget,
  speedOf,
  START_LENGTH,
  stepGlow,
  W,
  type GlowState,
} from './logic';

const DT = 1 / 120;
const run = (s: GlowState, seconds: number) => {
  const events: string[] = [];
  for (let t = 0; t < seconds && !s.over; t += DT) events.push(...stepGlow(s, DT));
  return events;
};

describe('glowtail logic', () => {
  it('starts heading up with three orbs and a short tail', () => {
    const s = createGlowState(createRng(1));
    expect(s.angle).toBeCloseTo(-Math.PI / 2);
    expect(s.orbs).toHaveLength(3);
    expect(s.body).toHaveLength(START_LENGTH);
    expect(s.orbs.every((o) => o.x > 0 && o.x < W && o.y > 0 && o.y < H)).toBe(true);
  });

  it('wraps angle differences the short way round', () => {
    expect(angleDiff(0.1, -0.1)).toBeCloseTo(0.2);
    expect(angleDiff(Math.PI - 0.1, -Math.PI + 0.1)).toBeCloseTo(-0.2);
  });

  it('swims straight and keeps its tail length', () => {
    const s = createGlowState(createRng(1));
    s.orbs = [];
    const x = s.head.x;
    run(s, 1);
    expect(s.head.x).toBeCloseTo(x);
    expect(s.head.y).toBeLessThan(H * 0.7 - 100);
    expect(s.body).toHaveLength(START_LENGTH);
  });

  it('turns towards the target at a limited rate', () => {
    const s = createGlowState(createRng(1));
    s.orbs = [];
    setTarget(s, { x: W - 20, y: s.head.y });
    stepGlow(s, DT);
    const turned = s.angle + Math.PI / 2;
    expect(turned).toBeGreaterThan(0);
    expect(turned).toBeLessThan(0.1);
    run(s, 0.5);
    expect(Math.abs(angleDiff(s.angle, 0))).toBeLessThan(0.3);
  });

  it('forgets the target on arrival and keeps going straight', () => {
    const s = createGlowState(createRng(1));
    s.orbs = [];
    setTarget(s, { x: s.head.x, y: s.head.y - 80 });
    run(s, 1);
    expect(s.target).toBeNull();
    expect(s.angle).toBeCloseTo(-Math.PI / 2);
  });

  it('eats orbs: scores, grows, speeds up and respawns', () => {
    const s = createGlowState(createRng(2));
    s.orbs = [{ x: s.head.x, y: s.head.y - 30, gold: false, ttl: 0 }];
    const v0 = speedOf(s);
    const events = run(s, 0.4);
    expect(events).toContain('orb');
    expect(s.score).toBe(POINTS_PER_ORB);
    expect(s.length).toBe(START_LENGTH + GROW_PER_ORB);
    expect(speedOf(s)).toBeGreaterThan(v0);
    expect(s.orbs.length).toBeGreaterThanOrEqual(1);
  });

  it('every fifth orb brings a golden orb that fades', () => {
    const s = createGlowState(createRng(3));
    s.eaten = 4;
    s.orbs = [{ x: s.head.x, y: s.head.y - 20, gold: false, ttl: 0 }];
    run(s, 0.2);
    const gold = s.orbs.find((o) => o.gold);
    expect(gold).toBeDefined();
    expect(gold!.ttl).toBeLessThanOrEqual(GOLD_TTL);
    gold!.ttl = 0.01;
    // Park somewhere safe and let it expire.
    s.keys.left = true;
    const events = run(s, 0.1);
    expect(events).toContain('gold-gone');
    expect(s.orbs.some((o) => o.gold)).toBe(false);
  });

  it('golden orbs are worth more', () => {
    const s = createGlowState(createRng(4));
    s.orbs = [{ x: s.head.x, y: s.head.y - 20, gold: true, ttl: GOLD_TTL }];
    run(s, 0.2);
    expect(s.score).toBe(POINTS_PER_GOLD);
  });

  it('hitting a wall ends the run on Normal', () => {
    const s = createGlowState(createRng(5));
    s.orbs = [];
    expect(run(s, 10)).toContain('over');
    expect(s.over).toBe(true);
  });

  it('edges wrap around on Easy', () => {
    const s = createGlowState(createRng(5), 'easy');
    s.orbs = [];
    run(s, 6);
    expect(s.over).toBe(false);
    expect(s.head.y).toBeGreaterThan(0);
  });

  it('tangling with your own tail ends the run', () => {
    const s = createGlowState(createRng(6));
    s.orbs = [];
    s.length = 200;
    s.head = { x: W / 2, y: H / 2 };
    s.keys.right = true; // keep circling
    expect(run(s, 8)).toContain('over');
  });

  it('a short tail can circle without dying', () => {
    const s = createGlowState(createRng(7));
    s.orbs = [];
    s.head = { x: W / 2, y: H / 2 };
    s.keys.right = true;
    run(s, 4);
    expect(s.over).toBe(false);
  });

  it('hard is faster than normal, easy slower', () => {
    const rng = createRng(8);
    expect(speedOf(createGlowState(rng, 'easy'))).toBeLessThan(speedOf(createGlowState(rng)));
    expect(speedOf(createGlowState(rng, 'hard'))).toBeGreaterThan(speedOf(createGlowState(rng)));
  });
});
