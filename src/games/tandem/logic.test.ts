import { describe, expect, it } from 'vitest';
import {
  BH, BIRD_R, BW, CONTESTS, fly, LEVELS, makeLevel, MATCH, newMatch, newProgress, PER_WORLD, replay, respawn, rival, ROPE, starsFor, step, stepMatch, STRETCH, unlocked, WORLDS,
} from './logic';

const open = () => {
  const w = makeLevel(0);
  Object.assign(w, { walls: [], spikes: [], storms: [], movers: [], winds: [], gems: [], basket: null });
  return w;
};

describe('tandem levels', () => {
  it('has thirty, in five worlds', () => expect(LEVELS).toBe(WORLDS * PER_WORLD));

  it.each(Array.from({ length: LEVELS }, (_, i) => [i + 1]))('level %i can be flown for three stars, but not by waiting', (n) => {
    const r = replay(n - 1);
    expect(r.done).toBe(true);
    expect(starsFor(0, r.gems, r.world.gems.length)).toBe(3);
    const idle = makeLevel(n - 1);
    for (let k = 0; k < 600; k++) expect(step(idle)).not.toContain('home');
  });

  it('keeps everything on the board', () => {
    for (let lv = 0; lv < LEVELS; lv++) {
      const w = makeLevel(lv);
      for (const p of [...w.gems, ...w.start.birds, w.start.ball]) expect(p.x > 0 && p.x < BW && p.y > 0 && p.y < BH, `level ${lv + 1}`).toBe(true);
      expect(w.basket!.x >= 0 && w.basket!.x + w.basket!.w <= BW && w.basket!.y + w.basket!.h <= BH, `level ${lv + 1}`).toBe(true);
    }
  });
});

describe('tandem physics', () => {
  it('the parcel hangs still between two level birds', () => {
    const w = open();
    for (let k = 0; k < 600; k++) step(w);
    expect(w.ball.held).toBe(true);
    expect(w.ball.x).toBeCloseTo((w.birds[0].x + w.birds[1].x) / 2, 0);
    expect(Math.hypot(w.ball.vx, w.ball.vy)).toBeLessThan(2);
  });
  it('it runs towards the lower bird', () => {
    const w = open();
    for (let k = 0; k < 200; k++) {
      fly(w, 0, { x: w.start.birds[0].x, y: w.start.birds[0].y + 40 }, 1 / 60);
      step(w);
    }
    expect(w.ball.x).toBeLessThan((w.birds[0].x + w.birds[1].x) / 2 - 10);
  });
  it('pulling apart throws it, and the rope catches it again', () => {
    const w = open();
    const y = 300;
    w.start = { ball: { x: 180, y: y + 40 }, birds: [{ x: 155, y }, { x: 205, y }] };
    respawn(w);
    for (let k = 0; k < 60; k++) step(w);
    let flew = false;
    for (let k = 0; k < 240; k++) {
      fly(w, 0, { x: 100, y }, 1 / 60);
      fly(w, 1, { x: 260, y }, 1 / 60);
      step(w);
      if (!w.ball.held && w.ball.y < y - 20) flew = true;
    }
    expect(flew).toBe(true);
    expect(w.ball.held).toBe(true);
  });
  it('the rope only stretches so far, and storms keep birds out', () => {
    const w = open();
    for (let k = 0; k < 200; k++) fly(w, 1, { x: 340, y: 540 }, 1 / 60);
    expect(Math.hypot(w.birds[0].x - w.birds[1].x, w.birds[0].y - w.birds[1].y)).toBeLessThanOrEqual(ROPE * STRETCH + 0.01);
    const s = makeLevel(18);
    for (let k = 0; k < 200; k++) {
      fly(s, 0, { x: 340, y: 300 }, 1 / 60);
      fly(s, 1, { x: 340, y: 300 }, 1 / 60);
    }
    for (const b of s.birds) expect(b.x).toBeLessThanOrEqual(s.storms[0]!.x - BIRD_R);
  });
  it('a parcel dropped past the rope is lost; spikes lose it too', () => {
    const w = open();
    w.ball.held = false;
    w.ball.y = w.birds[0].y + 80;
    const seen: string[] = [];
    for (let k = 0; k < 200; k++) seen.push(...step(w));
    expect(seen).toContain('lost');
    const v = open();
    v.spikes = [{ x: v.ball.x - 20, y: v.ball.y, w: 40, h: 20 }];
    expect(step(v)).toContain('lost');
  });
});

describe('tandem contests', () => {
  it.each(CONTESTS.map((c) => [c]))('%s: two computer birds play it out, someone scores, and it ends', (kind) => {
    let points = 0;
    const wins = [0, 0, 0];
    for (let seed = 1; seed <= 12; seed++) {
      const m = newMatch(kind, seed);
      for (let k = 0; k < (MATCH + 60) * 60 && m.winner < 0; k++) {
        // A little wobble, or two perfect mirrors would stand still for ever.
        for (const b of [0, 1] as const) {
          const to = rival(m, b);
          const p = m.w.birds[b];
          const d = Math.hypot(to.x - p.x, to.y - p.y) || 1;
          const s = Math.min(1, (200 + 60 * Math.sin(k / 37 + b * 2 + seed)) / 60 / d);
          fly(m.w, b, { x: p.x + (to.x - p.x) * s, y: p.y + (to.y - p.y) * s }, 1 / 60);
        }
        stepMatch(m);
        for (const b of [0, 1] as const) expect(b ? m.w.birds[b].x > BW / 2 : m.w.birds[b].x < BW / 2).toBe(true);
      }
      expect(m.winner).toBeGreaterThanOrEqual(0);
      wins[m.winner]!++;
      points += m.score[0] + m.score[1];
    }
    expect(points, `${kind} ${wins.join('/')}`).toBeGreaterThan(12);
  }, 30000); // twelve whole matches; slow under a parallel full run

  it.each(CONTESTS.map((c) => [c]))('%s: the computer beats someone who does nothing', (kind) => {
    let won = 0;
    for (let seed = 1; seed <= 6; seed++) {
      const m = newMatch(kind, seed);
      for (let k = 0; k < (MATCH + 60) * 60 && m.winner < 0; k++) {
        const to = rival(m, 1);
        const p = m.w.birds[1];
        const s = Math.min(1, 210 / 60 / (Math.hypot(to.x - p.x, to.y - p.y) || 1));
        fly(m.w, 1, { x: p.x + (to.x - p.x) * s, y: p.y + (to.y - p.y) * s }, 1 / 60);
        stepMatch(m);
      }
      if (m.winner === 1) won++;
    }
    expect(won).toBeGreaterThanOrEqual(4);
  });
});

it('tandem opens the first level of each world, then in order', () => {
  const p = newProgress();
  expect([0, 1, 6, 7].map((i) => unlocked(p, i))).toEqual([true, false, true, false]);
  p.stars[6] = 1;
  expect(unlocked(p, 7)).toBe(true);
});
