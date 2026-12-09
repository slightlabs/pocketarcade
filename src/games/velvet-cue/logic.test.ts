import { describe, expect, it } from 'vitest';
import { aimRay, aiShot, B, BR, canPlace, createGame, cue, groupOf, HEAD, L, next, physics, POCKETS, R, resolve, RIVALS, settle, shoot, T, targets, type Game } from './logic';

const roll = (g: Game) => {
  for (let i = 0; i < 3000 && g.phase === 'roll'; i++) settle(g, 1 / 60);
};
/** Clear the table except the given balls, placed where asked. */
const setup = (g: Game, at: Record<number, [number, number]>) => {
  for (const b of g.balls) {
    const p = at[b.n];
    b.down = !p;
    if (p) [b.x, b.y] = p;
    b.vx = b.vy = 0;
  }
  g.breakShot = false;
  g.inHand = false;
  g.kitchen = false;
};
const pocket = POCKETS[0]!;

describe('Velvet Cue', () => {
  it('racks fifteen balls with the eight in the middle', () => {
    const g = createGame(1, 'normal');
    expect(g.balls).toHaveLength(16);
    expect(new Set(g.balls.map((b) => b.n)).size).toBe(16);
    const eight = g.balls.find((b) => b.n === 8)!;
    expect(Math.abs(eight.x - (L + R) / 2)).toBeLessThan(1);
    expect(g.inHand && g.kitchen && g.breakShot).toBe(true);
  });

  it('ball in hand behind the line on the break, never on another ball', () => {
    const g = createGame(1, 'normal');
    expect(canPlace(g, 180, HEAD + 30)).toBe(true);
    expect(canPlace(g, 180, HEAD - 30)).toBe(false);
    const one = g.balls.find((b) => b.n === 1)!;
    g.kitchen = false;
    expect(canPlace(g, one.x + 5, one.y)).toBe(false);
  });

  it('the break spreads the rack and the balls come to rest', () => {
    const g = createGame(3, 'normal');
    shoot(g, -Math.PI / 2, 1);
    roll(g);
    expect(g.phase === 'aim' || g.phase === 'frame').toBe(true);
    expect(g.balls.every((b) => b.down || (b.x > L - 1 && b.x < R + 1 && b.y > T - 1 && b.y < B + 1))).toBe(true);
    expect(g.breakShot).toBe(false);
  });

  it('balls collide and conserve momentum along the line', () => {
    const balls = [
      { n: 0, x: 180, y: 400, vx: 0, vy: -600, down: false },
      { n: 1, x: 180, y: 300, vx: 0, vy: 0, down: false },
    ];
    for (let i = 0; i < 12; i++) physics(balls, 1 / 60, null);
    expect(balls[1]!.vy).toBeLessThan(-300);
    expect(Math.abs(balls[0]!.vy)).toBeLessThan(60);
  });

  it('potting a ball after the break claims that group and keeps the turn', () => {
    const g = createGame(1, 'normal');
    setup(g, { 0: [pocket[0] + 80, pocket[1] + 80], 3: [pocket[0] + 30, pocket[1] + 30], 8: [180, 400], 12: [250, 400] });
    shoot(g, Math.atan2(-1, -1), 0.4);
    roll(g);
    expect(g.balls.find((b) => b.n === 3)!.down).toBe(true);
    expect(g.groups).toEqual(['solid', 'stripe']);
    expect(g.turn).toBe(0);
    expect(g.note).toBe('again');
  });

  it('hitting the wrong group first is a foul and gives ball in hand', () => {
    const g = createGame(1, 'normal');
    setup(g, { 0: [180, 450], 12: [180, 300], 3: [100, 200], 8: [260, 200] });
    g.groups = ['solid', 'stripe'];
    shoot(g, -Math.PI / 2, 0.5);
    roll(g);
    expect(g.note).toBe('wrong');
    expect(g.turn).toBe(1);
    expect(g.inHand).toBe(true);
  });

  it('a scratch is a foul and returns the cue ball', () => {
    const g = createGame(1, 'normal');
    setup(g, { 0: [pocket[0] + 60, pocket[1] + 60], 3: [180, 450], 8: [260, 300] });
    g.groups = ['solid', 'stripe'];
    shoot(g, Math.atan2(-1, -1), 0.6);
    roll(g);
    expect(g.note).toBe('scratch');
    expect(cue(g).down).toBe(false);
    expect(g.turn).toBe(1);
  });

  it('the eight wins once your group is cleared, and loses the frame early', () => {
    const win = createGame(1, 'normal');
    setup(win, { 0: [pocket[0] + 80, pocket[1] + 80], 8: [pocket[0] + 30, pocket[1] + 30], 12: [250, 450] });
    win.groups = ['solid', 'stripe'];
    expect(targets(win, 0)).toEqual([8]);
    shoot(win, Math.atan2(-1, -1), 0.4);
    roll(win);
    expect(win.phase).toBe('frame');
    expect(win.frames).toEqual([1, 0]);
    const lose = createGame(1, 'normal');
    setup(lose, { 0: [pocket[0] + 80, pocket[1] + 80], 8: [pocket[0] + 30, pocket[1] + 30], 3: [250, 450] });
    lose.groups = ['solid', 'stripe'];
    lose.shot = { by: 0, first: 8, potted: [8], cushion: false };
    lose.balls.find((b) => b.n === 8)!.down = true;
    resolve(lose);
    expect(lose.frames).toEqual([0, 1]);
  });

  it('two frames win the match and bring the next rival; losing ends the run', () => {
    const g = createGame(1, 'normal');
    g.frames = [2, 0];
    g.winner = 0;
    g.phase = 'match';
    next(g);
    expect(g.rival).toBe(1);
    expect(g.frames).toEqual([0, 0]);
    expect(g.phase).toBe('aim');
    g.frames = [1, 2];
    g.winner = 1;
    g.phase = 'match';
    next(g);
    expect(g.phase).toBe('done');
    expect(RIVALS).toHaveLength(7);
  });

  it('the aim guide finds the first ball on the line', () => {
    const g = createGame(1, 'normal');
    setup(g, { 0: [180, 450], 5: [180, 300] });
    const hit = aimRay(g, -Math.PI / 2);
    expect(hit.ball?.n).toBe(5);
    expect(hit.y).toBeCloseTo(300 + BR * 2, 0);
  });

  it('the rival lines up a legal shot at an easy pot', () => {
    const g = createGame(1, 'hard');
    setup(g, { 0: [pocket[0] + 90, pocket[1] + 90], 3: [pocket[0] + 35, pocket[1] + 35], 8: [250, 450], 12: [100, 450] });
    g.groups = ['stripe', 'solid'];
    g.turn = 1;
    g.rival = 6;
    const a = aiShot(g);
    shoot(g, a.angle, a.power);
    roll(g);
    expect(g.balls.find((b) => b.n === 3)!.down).toBe(true);
    expect(groupOf(3)).toBe('solid');
  });
});
