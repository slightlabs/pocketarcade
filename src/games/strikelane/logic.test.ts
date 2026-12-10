import { describe, expect, it } from 'vitest';
import { bowl, finalScore, newCareer, newGame, rivalGame, settle, SPOTS, standing, statCost, step, totals, train, VENUES, type Game } from './logic';

const roll = (g: Game, c = newCareer(1, 'normal'), th = { x: 0, angle: 0, spin: 0, speed: 0.5 }) => {
  bowl(c, g, th);
  for (let i = 0; i < 60 * 12 && (g.phase === 'roll' || g.phase === 'settle'); i++) step(c, g, 1 / 60);
};

describe('Strikelane', () => {
  it('scores ten-pin bowling: strikes, spares, the tenth frame and a perfect 300', () => {
    expect(finalScore(Array.from({ length: 9 }, () => [10]).concat([[10, 10, 10]]))).toBe(300);
    expect(finalScore(Array.from({ length: 10 }, () => [9, 0]))).toBe(90);
    expect(finalScore(Array.from({ length: 9 }, () => [5, 5]).concat([[5, 5, 5]]))).toBe(150);
    const t = totals([[10], [7, 3], [9, 0]]);
    expect(t.slice(0, 3)).toEqual([20, 39, 48]);
    expect(totals([[10], [10]])[0]).toBeNull(); // strike bonus not known yet
  });

  it('ten pins stand in a triangle with the head pin nearest', () => {
    expect(SPOTS).toHaveLength(10);
    expect(Math.min(...SPOTS.map((s) => s[1]))).toBe(SPOTS[0]![1]);
  });

  it('a ball down the middle knocks pins over; a ball into the gutter knocks none', () => {
    const c = newCareer(2, 'normal');
    const g = newGame(c, 0, 0);
    roll(g, c);
    expect(g.frames[0]!.rolls[0]).toBeGreaterThan(3);
    const g2 = newGame(c, 0, 0);
    roll(g2, c, { x: 0.4, angle: 0.05, spin: 0, speed: 0.5 });
    expect(g2.frames[0]!.rolls[0]).toBe(0);
  });

  it('spin hooks the ball once it leaves the oil', () => {
    const c = newCareer(3, 'normal');
    c.stats.aim = 6;
    const track = (spin: number) => {
      const g = newGame(c, 0, 0);
      bowl(c, g, { x: 0, angle: 0, spin, speed: 0.5 });
      let xAtOil = 0;
      for (let i = 0; i < 400 && g.ball && g.ball.y < 17; i++) {
        step(c, g, 1 / 60);
        if (g.ball && g.ball.y < VENUES[0]!.oil) xAtOil = g.ball.x;
      }
      return { oil: xAtOil, end: g.ball?.x ?? 0 };
    };
    const hooked = track(1);
    expect(Math.abs(hooked.oil)).toBeLessThan(0.08);
    expect(hooked.end - hooked.oil).toBeGreaterThan(0.1);
    expect(track(-1).end).toBeLessThan(0);
  });

  it('a full game advances frame by frame to the end, and the rival plays ten frames', () => {
    const c = newCareer(4, 'normal');
    const g = newGame(c, 1, 0);
    for (let k = 0; k < 30 && g.phase !== 'done'; k++) roll(g, c);
    expect(g.phase).toBe('done');
    expect(g.frames.every((f) => f.rolls.length >= 1)).toBe(true);
    expect(rivalGame(g, 0.5)).toHaveLength(10);
    expect(standing(g)).toBe(10);
  });

  it('winning pays and advances; training costs coins', () => {
    const c = newCareer(5, 'normal');
    const g = newGame(c, 0, 2);
    g.frames = Array.from({ length: 10 }, () => ({ rolls: [10] }));
    g.frames[9]!.rolls = [10, 10, 10];
    g.rival = Array.from({ length: 10 }, () => [1, 1]);
    g.phase = 'done';
    const r = settle(c, g);
    expect(r).toMatchObject({ score: 300, won: true, title: true });
    expect(c.coins).toBe(VENUES[0]!.prize[0]);
    expect(c.unlocked).toBe(1);
    expect(train(c, 'aim')).toBe(true);
    expect(c.coins).toBe(VENUES[0]!.prize[0]! - statCost(1));
  });
});
