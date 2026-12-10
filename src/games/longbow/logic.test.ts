import { describe, expect, it } from 'vitest';
import { ARROWS, buyGear, drift, ENDS, EVENTS, FULL_DRAW, gearCost, holdBreath, newCareer, newMatch, nextEnd, ourTotal, place, release, scoreAt, startDraw, step, sway, type Career, type Match } from './logic';

const shoot = (c: Career, m: Match, hold = FULL_DRAW + 0.1) => {
  startDraw(m);
  while (m.draw < hold) step(c, m, 1 / 60);
  release(c, m);
  while (m.phase === 'fly') step(c, m, 1 / 60);
};

describe('Longbow', () => {
  it('rings score 10 at the centre down to 1 at the edge, 0 off the face', () => {
    expect(scoreAt(0, 0)).toMatchObject({ score: 10, x10: true });
    expect(scoreAt(0.08, 0).score).toBe(10);
    expect(scoreAt(0.15, 0).score).toBe(9);
    expect(scoreAt(0.95, 0).score).toBe(1);
    expect(scoreAt(1.05, 0).score).toBe(0);
  });

  it('three arrows make an end; rivals shoot; four ends settle the event and pay a prize', () => {
    const c = newCareer(5, 'normal');
    const m = newMatch(c, 0);
    for (let e = 0; e < ENDS; e++) {
      for (let a = 0; a < ARROWS; a++) {
        m.aimX = -drift(c, m);
        shoot(c, m);
      }
      expect(m.phase).toBe('endScore');
      expect(m.hits[e]).toHaveLength(ARROWS);
      expect(m.rivals.every((r) => typeof r[e] === 'number')).toBe(true);
      nextEnd(c, m);
    }
    expect(m.phase).toBe('done');
    const p = place(m);
    expect(c.coins).toBe(EVENTS[0]!.prize[p - 1]);
    expect(c.medals[0]).toBe(p);
    expect(ourTotal(m)).toBeGreaterThan(60); // aiming off for the wind at 18–35 m scores well
    expect(c.unlocked).toBe(p <= 2 ? 1 : 0);
  });

  it('an underdrawn arrow drops low; a twitch does not shoot', () => {
    const c = newCareer(9, 'easy');
    const m = newMatch(c, 0);
    m.wind = 0;
    startDraw(m);
    step(c, m, 0.1);
    expect(release(c, m)).toBe(false);
    expect(m.phase).toBe('aim');
    shoot(c, m, 0.3);
    expect(m.last!.y).toBeLessThan(-0.5);
  });

  it('holding breath steadies the bow; holding too long makes it shake', () => {
    const c = newCareer(1, 'normal');
    const m = newMatch(c, 3);
    startDraw(m);
    m.draw = FULL_DRAW + 0.5;
    m.t = 1.234;
    const amp = (v: [number, number]) => Math.hypot(...v);
    const base = amp(sway(c, m));
    expect(holdBreath(c, m)).toBe(true);
    expect(amp(sway(c, m))).toBeCloseTo(base * 0.35, 5);
    expect(holdBreath(c, m)).toBe(false); // already steadying
    m.breathT = 0;
    m.draw = FULL_DRAW + 8;
    expect(amp(sway(c, m))).toBeGreaterThan(base * 2);
  });

  it('gear costs coins, levels up to five, and reduces sway and drift', () => {
    const c = newCareer(2, 'normal');
    const m = newMatch(c, 5);
    m.wind = 4;
    m.t = 2;
    m.draw = FULL_DRAW;
    const s0 = Math.hypot(...sway(c, m));
    const d0 = drift(c, m);
    expect(buyGear(c, 'bow')).toBe(false);
    c.coins = 100000;
    for (let k = 0; k < 6; k++) {
      buyGear(c, 'bow');
      buyGear(c, 'arrows');
    }
    expect(c.gear.bow).toBe(5);
    expect(Math.hypot(...sway(c, m))).toBeLessThan(s0 * 0.7);
    expect(drift(c, m)).toBeLessThan(d0 * 0.75);
    expect(gearCost('bow', 2)).toBeGreaterThan(gearCost('bow', 1));
  });
});
