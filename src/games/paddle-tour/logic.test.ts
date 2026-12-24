import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import { BALL_R, createPaddleState, H, PADDLE_W, PLAYER_Y, POINTS_TO_WIN_SET, stepPaddle, W } from './logic';

const DT = 1 / 120;

describe('paddle tour logic', () => {
  it('serves after a short delay', () => {
    const rng = createRng(1);
    const s = createPaddleState(rng);
    expect(s.ball.vy).toBe(0);
    for (let i = 0; i < 120; i++) stepPaddle(s, DT, rng);
    expect(s.ball.vy).not.toBe(0);
  });

  it('player paddle deflects the ball upward', () => {
    const rng = createRng(2);
    const s = createPaddleState(rng);
    s.serveTimer = 0;
    s.ball = { x: s.player, y: PLAYER_Y - 20, vx: 0, vy: 300 };
    const events = [];
    for (let i = 0; i < 20; i++) events.push(...stepPaddle(s, DT, rng));
    expect(events).toContain('paddle');
    expect(s.ball.vy).toBeLessThan(0);
  });

  it('awards the CPU a point when the player misses', () => {
    const rng = createRng(3);
    const s = createPaddleState(rng);
    s.serveTimer = 0;
    s.player = PADDLE_W / 2;
    s.target = PADDLE_W / 2;
    s.ball = { x: W - 20, y: H - 10, vx: 0, vy: 400 };
    const events = [];
    for (let i = 0; i < 20; i++) events.push(...stepPaddle(s, DT, rng));
    expect(events).toContain('cpu-point');
    expect(s.cpuPoints).toBe(1);
  });

  it('awards the player a point past the CPU and advances sets', () => {
    const rng = createRng(4);
    const s = createPaddleState(rng);
    s.playerPoints = POINTS_TO_WIN_SET - 1;
    s.serveTimer = 0;
    s.cpu = W - PADDLE_W / 2;
    s.ball = { x: 20, y: BALL_R, vx: 0, vy: -400 };
    const events = [];
    for (let i = 0; i < 10; i++) events.push(...stepPaddle(s, DT, rng));
    expect(events).toContain('player-point');
    expect(events).toContain('set');
    expect(s.set).toBe(2);
    expect(s.totalPoints).toBe(1);
    expect(s.playerPoints).toBe(0);
  });

  it('ends the game when the CPU wins a set', () => {
    const rng = createRng(5);
    const s = createPaddleState(rng);
    s.cpuPoints = POINTS_TO_WIN_SET - 1;
    s.serveTimer = 0;
    s.player = PADDLE_W / 2;
    s.target = PADDLE_W / 2;
    s.ball = { x: W - 20, y: H - 10, vx: 0, vy: 400 };
    const events = [];
    for (let i = 0; i < 20; i++) events.push(...stepPaddle(s, DT, rng));
    expect(events).toContain('over');
    expect(s.over).toBe(true);
  });
});

describe('paddle tour rivals', () => {
  it('each set brings the next rival, then the champion stays', async () => {
    const { rivalOf, RIVALS } = await import('./logic');
    expect(rivalOf(1)).toBe(RIVALS[0]);
    expect(rivalOf(3).width).toBeGreaterThan(rivalOf(4).width);
    expect(rivalOf(12)).toBe(RIVALS[RIVALS.length - 1]);
  });

  it('a moving paddle puts spin on the ball, which bends its path', async () => {
    const { PLAYER_Y, BALL_R } = await import('./logic');
    const s = createPaddleState(() => 0.5);
    s.serveTimer = 0;
    s.player = 200;
    s.ball = { x: 240, y: PLAYER_Y - BALL_R - 2, vx: 0, vy: 300 };
    s.target = 240; // the paddle sweeps right into the ball
    stepPaddle(s, 1 / 60, () => 0.5);
    expect(s.spin).toBeGreaterThan(0);
    const vx = s.ball.vx;
    stepPaddle(s, 1 / 60, () => 0.5);
    expect(s.ball.vx).toBeGreaterThan(vx);
  });

  it('five returns in a row charge a smash, and the next hit is faster', async () => {
    const { PLAYER_Y, BALL_R, SMASH_AFTER } = await import('./logic');
    const s = createPaddleState(() => 0.5);
    s.serveTimer = 0;
    const hit = () => {
      s.player = 240;
      s.target = 240;
      s.ball = { x: 240, y: PLAYER_Y - BALL_R - 2, vx: 0, vy: 300 };
      return stepPaddle(s, 1 / 60, () => 0.5);
    };
    for (let k = 0; k < SMASH_AFTER - 1; k++) hit();
    expect(hit()).toContain('smash-ready');
    expect(s.smash).toBe(true);
    const plain = Math.abs(s.ball.vy);
    expect(hit()).toContain('smash');
    expect(Math.abs(s.ball.vy)).toBeGreaterThan(plain * 1.3);
  });
});
