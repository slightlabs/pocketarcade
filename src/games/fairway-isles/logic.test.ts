import { describe, expect, it } from 'vitest';
import { createRound, HOLES, MAX_STROKES, nextHole, onSand, parSoFar, resultName, score, segments, shoot, step, total, type Round } from './logic';

const roll = (r: Round, max = 20) => {
  for (let t = 0; t < max && r.phase === 'roll'; t += 1 / 60) step(r, 1 / 60);
};

describe('Fairway Isles', () => {
  it('has eighteen holes in three courses with tees and cups on the fairway', () => {
    expect(HOLES).toHaveLength(18);
    for (const h of HOLES) {
      expect(h.par).toBeGreaterThanOrEqual(2);
      expect(h.poly.length % 2).toBe(0);
      expect(Math.hypot(h.tee[0] - h.cup[0], h.tee[1] - h.cup[1])).toBeGreaterThan(150);
    }
  });

  it('a putt rolls, slows and stops on the green', () => {
    const r = createRound();
    expect(shoot(r, -Math.PI / 2 + 0.3, 0.3)).toBe(true);
    expect(r.strokes).toBe(1);
    expect(shoot(r, 0, 1)).toBe(false);
    roll(r);
    expect(r.phase).toBe('aim');
    expect(r.ball.y).toBeLessThan(HOLES[0]!.tee[1]);
  });

  it('a firm straight putt on hole one drops, and the card records it', () => {
    const r = createRound();
    shoot(r, -Math.PI / 2, 0.55);
    roll(r);
    expect(r.phase).toBe('sunk');
    expect(r.cards).toEqual([1]);
    expect(resultName(2, 1)).toBe('ace');
    nextHole(r);
    expect(r.hole).toBe(1);
    expect(r.strokes).toBe(0);
    expect(r.ball.x).toBe(HOLES[1]!.tee[0]);
  });

  it('a ball hit far too hard bounces off the walls and stays inside', () => {
    const r = createRound();
    shoot(r, 0.3, 1);
    roll(r);
    const h = HOLES[0]!;
    expect(r.ball.x).toBeGreaterThan(h.poly[0]!);
    expect(r.ball.x).toBeLessThan(h.poly[2]!);
  });

  it('water costs a stroke and returns the ball', () => {
    const r = createRound();
    r.hole = 6;
    const h = HOLES[6]!;
    r.ball = { x: 80, y: 400, vx: 0, vy: 0 };
    shoot(r, -Math.PI / 2, 0.6);
    roll(r);
    expect(r.strokes).toBe(2);
    expect([r.ball.x, r.ball.y]).toEqual([80, 400]);
    expect(h.water!.length).toBeGreaterThan(0);
  });

  it('sand slows the ball far more than grass', () => {
    const dist = (sand: boolean) => {
      const r = createRound();
      r.hole = 7;
      const h = HOLES[7]!;
      const [sx, sy] = h.sand![0]!;
      r.ball = sand ? { x: sx - 30, y: sy, vx: 0, vy: 0 } : { x: 60, y: 480, vx: 0, vy: 0 };
      const x0 = r.ball.x;
      shoot(r, 0, 0.2);
      roll(r);
      return r.ball.x - x0;
    };
    expect(onSand(HOLES[7]!, HOLES[7]!.sand![0]![0], HOLES[7]!.sand![0]![1])).toBe(true);
    expect(dist(true)).toBeLessThan(dist(false));
  });

  it('windmills turn over time', () => {
    const h = HOLES[5]!;
    const a = segments(h, 0).at(-1)!;
    const b = segments(h, 1).at(-1)!;
    expect(a).not.toEqual(b);
  });

  it('a hole is picked up at the stroke limit, and the round ends after eighteen', () => {
    const r = createRound();
    r.strokes = MAX_STROKES - 1;
    shoot(r, Math.PI / 2, 0.1);
    roll(r);
    expect(r.phase).toBe('sunk');
    expect(r.cards[0]).toBe(MAX_STROKES);
    r.hole = 17;
    r.phase = 'sunk';
    nextHole(r);
    expect(r.phase).toBe('done');
  });

  it('scores reward strokes under par', () => {
    const r = createRound();
    r.cards = [2, 3];
    expect(total(r)).toBe(5);
    expect(parSoFar(r)).toBe(5);
    const even = score(r);
    r.cards = [1, 2];
    expect(score(r)).toBeGreaterThan(even);
  });
});
