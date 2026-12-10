import { describe, expect, it } from 'vitest';
import { BALL_R, buildBricks, createBrickState, launch, PADDLE_Y, stepBricks, W } from './logic';

const DT = 1 / 120;

describe('brick breaker logic', () => {
  it('keeps the ball on the paddle until launched', () => {
    const s = createBrickState();
    s.target = 100;
    stepBricks(s, DT);
    expect(s.ball.x).toBe(s.paddleX);
    expect(s.ball.vy).toBe(0);
    launch(s);
    expect(s.ball.vy).toBeLessThan(0);
  });

  it('clamps the paddle inside the playfield', () => {
    const s = createBrickState();
    s.target = -500;
    stepBricks(s, DT);
    expect(s.paddleX).toBe(s.paddleW / 2);
    s.target = 5000;
    stepBricks(s, DT);
    expect(s.paddleX).toBe(W - s.paddleW / 2);
  });

  it('breaks a brick and scores', () => {
    const s = createBrickState();
    const br = s.bricks[s.bricks.length - 1]!;
    const before = s.bricks.length;
    s.stuck = false;
    s.ball = { x: br.x + br.w / 2, y: br.y + br.h + BALL_R + 2, vx: 0, vy: -300 };
    for (let i = 0; i < 20; i++) stepBricks(s, DT);
    expect(s.bricks.length).toBe(before - 1);
    expect(s.score).toBeGreaterThan(0);
    expect(s.ball.vy).toBeGreaterThan(0);
  });

  it('bounces off the paddle upwards', () => {
    const s = createBrickState();
    s.bricks = buildBricks(1);
    s.stuck = false;
    s.ball = { x: s.paddleX, y: PADDLE_Y - 30, vx: 0, vy: 300 };
    let events: string[] = [];
    for (let i = 0; i < 30 && !events.includes('paddle'); i++) events = stepBricks(s, DT);
    expect(events).toContain('paddle');
    expect(s.ball.vy).toBeLessThan(0);
  });

  it('loses a life when the ball falls, then ends the game', () => {
    const s = createBrickState();
    s.lives = 1;
    s.stuck = false;
    s.paddleX = 50;
    s.target = 50;
    s.ball = { x: 400, y: 630, vx: 0, vy: 400 };
    let events: string[] = [];
    for (let i = 0; i < 60 && !events.includes('over'); i++) events = stepBricks(s, DT);
    expect(events).toContain('over');
    expect(s.over).toBe(true);
  });

  it('advances the level when all bricks are cleared', () => {
    const s = createBrickState();
    s.bricks = [];
    s.stuck = false;
    s.ball.vy = -100;
    const events = stepBricks(s, DT);
    expect(events).toContain('level');
    expect(s.level).toBe(2);
    expect(s.bricks.length).toBeGreaterThan(0);
    expect(s.stuck).toBe(true);
  });
});

describe('brick breaker levels and power-ups', () => {
  it('every level has breakable bricks and the worlds get tougher', async () => {
    const { LEVELS, layout } = await import('./logic');
    for (let l = 1; l <= LEVELS; l++) {
      const b = buildBricks(l);
      expect(b.some((x) => x.kind !== 'steel'), `level ${l}`).toBe(true);
      expect(layout(l).every((row) => row.length === 10), `level ${l} width`).toBe(true);
    }
    const tough = (l: number) => buildBricks(l).filter((b) => b.kind === 'tough').length;
    expect(tough(26)).toBeGreaterThan(tough(2));
  });

  it('steel bounces but does not break, and does not block the level', async () => {
    const { remaining } = await import('./logic');
    const s = createBrickState();
    s.bricks = buildBricks(1).slice(0, 1);
    const steel = s.bricks[0]!;
    steel.kind = 'steel';
    s.stuck = false;
    s.ball = { x: steel.x + steel.w / 2, y: steel.y + steel.h + BALL_R + 2, vx: 0, vy: -300 };
    expect(remaining(s)).toBe(0);
    const ev = stepBricks(s, DT);
    expect(ev).toContain('level');
  });

  it('a bomb breaks its neighbours', () => {
    const s = createBrickState();
    s.rnd = () => 0.99; // no power-ups
    const row = buildBricks(1).filter((b) => b.row === 0);
    row[4]!.kind = 'bomb';
    s.bricks = [...row, ...buildBricks(1).filter((b) => b.row === 3)];
    const bomb = row[4]!;
    s.stuck = false;
    s.ball = { x: bomb.x + bomb.w / 2, y: bomb.y + bomb.h + BALL_R + 2, vx: 0, vy: -300 };
    let ev: string[] = [];
    for (let i = 0; i < 20 && !ev.includes('boom'); i++) ev = stepBricks(s, DT);
    expect(ev).toContain('boom');
    expect(s.bricks.filter((b) => b.row === 0)).toHaveLength(7);
  });

  it('power-ups: wide paddle, multi-ball keeps the round alive, fire burns through', async () => {
    const { paddleWidth } = await import('./logic');
    const s = createBrickState();
    s.stuck = false;
    s.ball = { x: 240, y: 300, vx: 0, vy: -300 };
    s.powers = [{ x: s.paddleX, y: PADDLE_Y - 2, kind: 'wide' }];
    stepBricks(s, DT);
    expect(paddleWidth(s)).toBeCloseTo(s.paddleW * 1.5);
    s.powers = [{ x: s.paddleX, y: PADDLE_Y - 2, kind: 'multi' }];
    stepBricks(s, DT);
    expect(s.extra).toHaveLength(2);
    const lives = s.lives;
    s.ball = { x: 400, y: 700, vx: 0, vy: 300 };
    stepBricks(s, DT);
    expect(s.lives).toBe(lives); // another ball took over
    expect(s.extra).toHaveLength(1);

    const f = createBrickState();
    f.rnd = () => 0.99;
    f.fireT = 5;
    const col = buildBricks(1).filter((b) => b.x < 40);
    f.bricks = [...col, ...buildBricks(1).filter((b) => b.x > 400)];
    f.stuck = false;
    const low = col[col.length - 1]!;
    f.ball = { x: low.x + low.w / 2, y: low.y + low.h + BALL_R + 2, vx: 0, vy: -300 };
    for (let i = 0; i < 80; i++) stepBricks(f, DT);
    expect(f.bricks.filter((b) => b.x < 40)).toHaveLength(0); // burned up the whole column
  });

  it('a bonus life every fifth level', () => {
    const s = createBrickState();
    s.level = 5;
    s.bricks = [];
    s.stuck = false;
    const lives = s.lives;
    expect(stepBricks(s, DT)).toContain('life');
    expect(s.lives).toBe(lives + 1);
  });
});
