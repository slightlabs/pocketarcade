import { describe, expect, it } from 'vitest';
import { bomb, createRun, H, nextStage, pick, STAGE_TIME, STAGES, step, W, type Run } from './logic';

const run = (r: Run, secs: number, x = r.x, y = r.y) => {
  const ev = [];
  for (let t = 0; t < secs; t += 1 / 60) ev.push(...step(r, 1 / 60, x, y));
  return ev;
};

describe('Aether Wing', () => {
  it('starts on stage one with three ships, two bombs and starting power', () => {
    const r = createRun(1, 'normal');
    expect(r.lives).toBe(3);
    expect(r.bombs).toBe(2);
    expect(r.power).toBe(1);
    expect(createRun(1, 'easy').lives).toBe(4);
  });

  it('the ship fires on its own and follows where it is steered, inside the screen', () => {
    const r = createRun(1, 'normal');
    run(r, 0.2, -50, 9999);
    expect(r.shots.length).toBeGreaterThan(0);
    expect(r.x).toBeGreaterThanOrEqual(12);
    expect(r.y).toBeLessThanOrEqual(H - 30);
  });

  it('more power means more guns', () => {
    const one = createRun(1, 'normal');
    run(one, 0.01);
    const five = createRun(1, 'normal');
    five.power = 5;
    five.wing = 2;
    run(five, 0.01);
    expect(five.shots.length).toBe(7);
    expect(one.shots.length).toBe(1);
  });

  it('waves arrive and shots destroy foes for points', () => {
    const r = createRun(2, 'normal');
    r.inv = 999;
    const ev = run(r, 20, W / 2, H - 110);
    expect(ev.some((e) => e.t === 'boom')).toBe(true);
    expect(r.score).toBeGreaterThan(0);
  });

  it('a bullet costs a ship and a power level, with a moment of safety', () => {
    const r = createRun(1, 'normal');
    r.inv = 0;
    r.power = 3;
    r.bullets.push({ x: r.x, y: r.y, vx: 0, vy: 0, r: 4 });
    const ev = run(r, 1 / 60);
    expect(ev.some((e) => e.t === 'die')).toBe(true);
    expect(r.lives).toBe(2);
    expect(r.power).toBe(2);
    expect(r.inv).toBeGreaterThan(2);
  });

  it('the shield soaks one hit', () => {
    const r = createRun(1, 'normal');
    r.inv = 0;
    r.shield = true;
    r.bullets.push({ x: r.x, y: r.y, vx: 0, vy: 0, r: 4 });
    expect(run(r, 1 / 60).some((e) => e.t === 'shield')).toBe(true);
    expect(r.lives).toBe(3);
    expect(r.shield).toBe(false);
  });

  it('a bomb clears bullets and damages foes', () => {
    const r = createRun(1, 'normal');
    r.bullets.push({ x: 100, y: 100, vx: 0, vy: 0, r: 4 });
    r.foes.push({ k: 'turret', x: 100, y: 150, vx: 0, vy: 0, hp: 100, max: 100, t: 0, fire: 9, a: 0, r: 18, flash: 0 });
    expect(bomb(r).length).toBe(1);
    expect(r.bombs).toBe(1);
    expect(r.bullets).toHaveLength(0);
    expect(r.foes[0]!.hp).toBe(60);
  });

  it('power-ups and medals are collected; medals build a chain', () => {
    const r = createRun(1, 'normal');
    r.items.push({ x: r.x, y: r.y, vy: 0, k: 'p' }, { x: r.x, y: r.y, vy: 0, k: 'm' }, { x: r.x, y: r.y, vy: 0, k: 'm' });
    run(r, 1 / 60);
    expect(r.power).toBe(2);
    expect(r.chain).toBe(2);
    expect(r.score).toBe(300);
  });

  it('the boss arrives after the waves, and beating it leads to an upgrade pick', () => {
    const r = createRun(1, 'normal');
    r.t = STAGE_TIME;
    r.inv = 999;
    const ev = run(r, 0.1);
    expect(ev.some((e) => e.t === 'boss')).toBe(true);
    const boss = r.foes.find((f) => f.k === 'boss')!;
    boss.hp = 0;
    run(r, 3);
    expect(r.phase).toBe('pick');
    expect(r.picks).toHaveLength(3);
    const wing = r.wing;
    const p = r.picks[0]!;
    expect(pick(r, p)).toBe(true);
    expect(r.stage).toBe(1);
    expect(r.phase).toBe('play');
    if (p === 'wing') expect(r.wing).toBe(wing + 1);
  });

  it('clearing the last stage wins; losing every ship ends the run', () => {
    const r = createRun(1, 'normal');
    for (let i = 0; i < STAGES - 1; i++) nextStage(r);
    r.phase = 'clear';
    r.clearT = 0;
    run(r, 3);
    expect(r.phase).toBe('won');
    const d = createRun(1, 'normal');
    d.lives = 0;
    d.inv = 0;
    d.bullets.push({ x: d.x, y: d.y, vx: 0, vy: 0, r: 4 });
    run(d, 1 / 60);
    expect(d.phase).toBe('over');
  });
});
