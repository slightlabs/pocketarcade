import { describe, expect, it } from 'vitest';
import { BUMPERS, createTable, FLIPPERS, LANE_X, LANES, launch, PLUNGE_Y, STAR, step, TARGETS, type Ev, type Table } from './logic';

const run = (t: Table, secs: number) => {
  const ev: Ev[] = [];
  for (let s = 0; s < secs; s += 1 / 60) ev.push(...step(t, 1 / 60));
  return ev;
};
const free = (t: Table, x: number, y: number, vx = 0, vy = 0) => {
  t.balls = [{ x, y, vx, vy, lane: false }];
};

describe('Starfall Pinball', () => {
  it('starts with a ball on the plunger and three to play', () => {
    const t = createTable();
    expect(t.balls).toHaveLength(1);
    expect(t.balls[0]!.lane).toBe(true);
    expect(t.left).toBe(2);
    run(t, 1);
    expect(t.balls[0]!.y).toBe(PLUNGE_Y);
  });

  it('the plunger launches the ball out onto the table', () => {
    const t = createTable();
    t.plunge = 0.5;
    expect(launch(t)).toBe(true);
    expect(launch(t)).toBe(false);
    run(t, 0.6);
    expect(t.balls[0]!.lane).toBe(false);
    expect(t.balls[0]!.x).toBeLessThan(LANE_X);
  });

  it('a held flipper swings up and bats the ball upward', () => {
    const t = createTable();
    const f = FLIPPERS[0]!;
    free(t, f.x + 40, f.y + 8, 0, 50);
    t.save = 0;
    t.held = [true, false];
    run(t, 0.1);
    expect(t.flip[0]).toBeCloseTo(f.up);
    expect(t.balls[0]!.vy).toBeLessThan(-300);
  });

  it('pop bumpers kick and score', () => {
    const t = createTable();
    const [x, y, r] = BUMPERS[0]!;
    free(t, x, y - r - 12, 0, 200);
    const ev = run(t, 0.1);
    expect(ev.some((e) => e.t === 'bump')).toBe(true);
    expect(t.score).toBeGreaterThanOrEqual(100);
  });

  it('clearing the drop targets twice starts multiball', () => {
    const t = createTable();
    t.targets = [false, false, false, true];
    t.banks = 1;
    const [x, y] = TARGETS[3]!;
    free(t, x - 20, y, 400, 0);
    const ev = run(t, 0.05);
    expect(ev.some((e) => e.t === 'bank')).toBe(true);
    expect(t.targets.every(Boolean)).toBe(true);
    expect(t.balls).toHaveLength(2);
    expect(t.jackpot).toBe(true);
  });

  it('lighting all three lanes raises the multiplier', () => {
    const t = createTable();
    t.lanes = [true, true, false];
    const [x, y] = LANES[2]!;
    free(t, x, y);
    run(t, 1 / 60);
    expect(t.mult).toBe(2);
    expect(t.lanes).toEqual([false, false, false]);
  });

  it('the star scores a jackpot during multiball', () => {
    const t = createTable();
    const [x, y, r] = STAR;
    t.jackpot = true;
    t.balls = [
      { x: x - r - 14, y, vx: 400, vy: 0, lane: false },
      { x: 200, y: 300, vx: 0, vy: 0, lane: false },
    ];
    const ev = run(t, 0.05);
    expect(ev.some((e) => e.t === 'jackpot')).toBe(true);
    expect(t.score).toBeGreaterThanOrEqual(5000);
  });

  it('a drained ball is saved early, then costs a ball, and the game ends', () => {
    const t = createTable();
    free(t, 171, 630, 0, 300);
    t.save = 5;
    expect(run(t, 0.1).some((e) => e.t === 'saved')).toBe(true);
    expect(t.left).toBe(2);
    for (let k = 0; k < 3; k++) {
      t.save = 0;
      free(t, 171, 630, 0, 300);
      run(t, 0.1);
    }
    expect(t.phase).toBe('over');
  });

  it('scoring past the threshold earns an extra ball', () => {
    const t = createTable();
    t.score = t.next - 50;
    const [x, y, r] = BUMPERS[1]!;
    free(t, x, y - r - 12, 0, 200);
    const ev = run(t, 0.1);
    expect(ev.some((e) => e.t === 'extra')).toBe(true);
    expect(t.left).toBe(3);
  });
});
