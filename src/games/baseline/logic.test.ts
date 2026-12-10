import { describe, expect, it } from 'vitest';
import { award, box, callOf, HW, intercept, L, myStats, newCareer, newMatch, rank, settle, statCost, step, swing, toss, TOSS_PEAK, TOURS, train, type Match } from './logic';

const run = (m: Match, secs: number, onFrame?: (m: Match) => void) => {
  const cfg = { me: myStats(newCareer(1, 'normal')) };
  for (let i = 0; i < secs * 60 && m.phase !== 'point' && m.phase !== 'done'; i++) {
    onFrame?.(m);
    step(m, cfg, 1 / 60);
  }
};

describe('Baseline', () => {
  it('scores like tennis: 15-30-40, deuce and advantage, games and a tiebreak at 4–4', () => {
    const m = newMatch(newCareer(1, 'normal'), 0, 0);
    award(m, 0);
    award(m, 0);
    expect(callOf(m)).toEqual(['30', '0']);
    award(m, 1);
    award(m, 1);
    award(m, 0);
    award(m, 1);
    expect(callOf(m)).toEqual(['40', '40']);
    award(m, 0);
    expect(callOf(m)).toEqual(['AD', '40']);
    expect(award(m, 0)).toBe('game');
    expect(m.games).toEqual([1, 0]);
    expect(m.server).toBe(1); // serve alternates each game
    m.games = [4, 3];
    m.pts = [0, 0];
    for (let k = 0; k < 4; k++) award(m, 1);
    expect(m.games).toEqual([4, 4]);
    expect(m.tb).toBe(true);
    for (let k = 0; k < 6; k++) award(m, 0);
    for (let k = 0; k < 6; k++) award(m, 1);
    expect(m.phase).not.toBe('done');
    award(m, 0);
    expect(award(m, 0)).toBe('done');
    expect(m.games).toEqual([5, 4]);
  });

  it('a well-timed serve lands in the diagonal box and the receiver can plan a return', () => {
    let inBox = 0;
    for (let seed = 1; seed <= 30; seed++) {
      const m = newMatch(newCareer(seed, 'normal'), 0, 0);
      const bx = box(m);
      expect(bx.sign).toBe(-1); // deuce court: from the right to the far left box
      run(m, 0.5);
      toss(m);
      run(m, TOSS_PEAK);
      swing(m, { at: m.t, ax: 0, pw: 0.5 });
      let landed: { x: number; y: number } | null = null;
      run(m, 3, (mm) => {
        if (!landed && mm.ball && mm.ball.bounces === 1) landed = { x: mm.ball.x, y: mm.ball.y };
      });
      if (landed && (landed as { x: number }).x < 0 && (landed as { y: number }).y > 0 && (landed as { y: number }).y < 6.4) inBox++;
    }
    expect(inBox).toBeGreaterThan(20);
  });

  it('balls that land out lose the point for the hitter; a missed return loses it for the receiver', () => {
    const m = newMatch(newCareer(2, 'normal'), 0, 0);
    m.phase = 'rally';
    m.ball = { x: 0, y: -10, z: 1, vx: 0, vy: 30, vz: 3, bounces: 0, by: 0, serve: false };
    run(m, 3);
    expect(m.last).toMatchObject({ winner: 1, why: 'out', by: 0 });
    const n = newMatch(newCareer(2, 'normal'), 0, 0);
    n.phase = 'rally';
    n.ball = { x: 0, y: 10, z: 1, vx: 0, vy: -16, vz: 3, bounces: 0, by: 1, serve: false };
    n.plan = intercept(n, 0);
    expect(n.plan?.ok).toBe(true);
    run(n, 4); // never swing
    expect(n.last).toMatchObject({ winner: 1, why: 'miss' });
  });

  it('a timed swing returns the ball over the net into the far court', () => {
    let good = 0;
    for (let seed = 1; seed <= 20; seed++) {
      const n = newMatch(newCareer(seed, 'normal'), 0, 0);
      n.phase = 'rally';
      n.ball = { x: 0.5, y: 10, z: 1, vx: -0.3, vy: -16, vz: 3, bounces: 0, by: 1, serve: false };
      n.plan = intercept(n, 0);
      let swung = false;
      let far: number | null = null;
      run(n, 5, (mm) => {
        if (!swung && mm.plan && mm.ball?.by === 1 && mm.t >= mm.plan.t) {
          swung = true;
          swing(mm, { at: mm.t, ax: 0, pw: 0.5 });
        }
        if (mm.ball?.by === 0 && mm.ball.bounces === 1 && far === null) far = mm.ball.y;
      });
      if (far !== null && far > 0 && far < L && Math.abs(n.ball?.x ?? 0) < HW + 1) good++;
    }
    expect(good).toBeGreaterThan(14);
  });

  it('career: prizes and ranking points on exit, a final unlocks the next event, training costs coins', () => {
    const c = newCareer(4, 'normal');
    const m = newMatch(c, 0, 2);
    m.games = [4, 2];
    m.phase = 'done';
    const r = settle(c, m);
    expect(r.title).toBe(true);
    expect(c.coins).toBe(TOURS[0]!.prize[3]);
    expect(c.titles).toBe(1);
    expect(c.unlocked).toBe(1);
    expect(rank(c)).toBeLessThan(300);
    const lvl = c.stats.speed;
    expect(train(c, 'speed')).toBe(true);
    expect(c.stats.speed).toBe(lvl + 1);
    expect(c.coins).toBe(TOURS[0]!.prize[3]! - statCost(lvl));
    const q = newMatch(c, 1, 0);
    q.games = [1, 4];
    q.phase = 'done';
    expect(settle(c, q).next).toBe(false);
    expect(c.best[1]).toBe(1);
  });
});
