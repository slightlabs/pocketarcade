import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import { CPU_SPEED, H, STALL_TIME, bottomTarget, HUMAN_SPEED, MALLET_R, MAX_PUCK, PUCK_R, W, WIN_POINTS, clampToHalf, collide, cpuTarget, newTable, pointsFor, setTarget, step, winner } from './logic';

const run = (t: ReturnType<typeof newTable>, secs: number, speeds: [number, number] = [HUMAN_SPEED, HUMAN_SPEED]) => {
  const events = { hits: 0, rails: 0, goals: [] as number[] };
  for (let k = 0; k < secs * 60; k++) {
    const ev = step(t, 1 / 60, speeds);
    if (ev.hit) events.hits++;
    if (ev.rail) events.rails++;
    if (ev.goal !== null) events.goals.push(ev.goal);
  }
  return events;
};

describe('air hockey', () => {
  it('keeps mallets in their own half', () => {
    expect(clampToHalf(0, -50, 10)).toEqual({ x: MALLET_R, y: H / 2 + MALLET_R });
    expect(clampToHalf(1, W + 50, H)).toEqual({ x: W - MALLET_R, y: H / 2 - MALLET_R });
    const t = newTable();
    setTarget(t, 0, W / 2, 0);
    run(t, 1);
    expect(t.mallets[0].y).toBeGreaterThanOrEqual(H / 2 + MALLET_R - 0.01);
  });

  it('bounces off the side rails and loses a little speed', () => {
    const t = newTable();
    t.puck = { x: W - 40, y: H / 2, vx: 600, vy: 0 };
    const ev = run(t, 0.2);
    expect(ev.rails).toBeGreaterThan(0);
    expect(t.puck.vx).toBeLessThan(0);
    expect(Math.abs(t.puck.vx)).toBeLessThan(600);
  });

  it('scores through the goal mouth but bounces off the end rail beside it', () => {
    const t = newTable();
    t.mallets[1].x = t.targets[1].x = 30; // keep the top mallet out of the way
    t.puck = { x: W / 2, y: 140, vx: 0, vy: -700 };
    const ev = run(t, 0.5);
    expect(ev.goals).toEqual([0]);
    expect(t.score).toEqual([1, 0]);
    expect(t.pause).toBeGreaterThan(0);
    // The puck restarts still, in the conceding (top) half.
    expect(t.puck.y).toBeLessThan(H / 2);

    const u = newTable();
    u.mallets[1].x = u.targets[1].x = W / 2;
    u.puck = { x: 30, y: 140, vx: 0, vy: -700 };
    const ev2 = run(u, 0.4);
    expect(ev2.goals).toEqual([]);
    expect(u.puck.vy).toBeGreaterThan(0);
  });

  it('a moving mallet sends the puck off faster, capped at the top speed', () => {
    const p = { x: 100, y: 300 - (PUCK_R + MALLET_R) + 2, vx: 0, vy: 0 };
    const m = { x: 100, y: 300, vx: 0, vy: -3000 };
    expect(collide(p, m)).toBe(true);
    expect(p.vy).toBeLessThan(0);
    expect(Math.hypot(p.vx, p.vy)).toBeLessThanOrEqual(MAX_PUCK + 1e-6);
    expect(Math.hypot(p.x - m.x, p.y - m.y)).toBeCloseTo(PUCK_R + MALLET_R);
  });

  it('a fast shot never passes through a mallet', () => {
    const t = newTable();
    t.mallets[1].x = t.targets[1].x = W / 2;
    t.mallets[1].y = t.targets[1].y = 80;
    t.puck = { x: W / 2, y: 400, vx: 0, vy: -MAX_PUCK };
    const ev = run(t, 0.6);
    expect(ev.hits).toBeGreaterThan(0);
    expect(ev.goals).toEqual([]);
  });

  it('the computer defends in front of its goal and attacks a puck in its half', () => {
    const t = newTable();
    t.puck = { x: 60, y: 450, vx: 0, vy: -200 };
    const d = cpuTarget(t, 'normal', createRng(1));
    expect(d.y).toBeLessThan(120);
    expect(Math.abs(d.x - W / 2)).toBeLessThan(80);
    // A still puck in its half: it heads for the puck's far side, then through it.
    t.puck = { x: W / 2, y: 200, vx: 0, vy: 0 };
    t.mallets[1] = { x: W / 2, y: 120, vx: 0, vy: 0 };
    const a = cpuTarget(t, 'normal', createRng(1));
    expect(a.y).toBeLessThan(200);
  });

  it('puts a stuck or pinned puck back in play', () => {
    const t = newTable();
    t.puck = { x: PUCK_R, y: H - PUCK_R, vx: 0, vy: 0 };
    setTarget(t, 0, 0, H); // jam the mallet into the corner on top of it
    let faceoff = false;
    for (let k = 0; k < 60 * (STALL_TIME + 1) && !faceoff; k++) faceoff = step(t, 1 / 60, [HUMAN_SPEED, HUMAN_SPEED]).faceoff;
    expect(faceoff).toBe(true);
    expect(t.puck).toMatchObject({ x: W / 2, y: (3 * H) / 4, vx: 0, vy: 0 });
  });

  it('Hard beats Normal to seven, and scores add up', () => {
    const rng = createRng(3);
    const t = newTable();
    // Normal at the bottom against Hard at the top: Hard should win.
    for (let k = 0; k < 60 * 600 && winner(t) === null; k++) {
      const b = bottomTarget(t, 'normal', rng);
      setTarget(t, 0, b.x, b.y);
      const c = cpuTarget(t, 'hard', rng);
      setTarget(t, 1, c.x, c.y);
      step(t, 1 / 60, [CPU_SPEED.normal, CPU_SPEED.hard]);
    }
    expect(winner(t)).toBe(1);
    expect(pointsFor(t, winner(t) === 0, 'easy')).toBe(t.score[0] * 20 + (winner(t) === 0 ? WIN_POINTS.easy : 0));
  });
});
