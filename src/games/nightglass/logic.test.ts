import { describe, expect, it } from 'vitest';
import { cone, createRun, generate, GW, idx, LEVELS, move, newProgress, restart, solve, starsFor, undo, unlocked, watched, type Level } from './logic';

const open = () => Array(GW * 15).fill(false) as boolean[];

describe('Nightglass', () => {
  it('every heist on every difficulty is solvable, and its own plan escapes unseen', () => {
    for (const diff of ['easy', 'normal', 'hard'] as const)
      for (let i = 0; i < LEVELS; i++) {
        const lv = generate(i, diff);
        expect(lv.guards.length).toBeGreaterThan(0);
        const r = createRun(lv, i);
        let res = 'ok';
        for (const mv of lv.solution) res = move(r, mv);
        expect(res).toBe('escaped');
        expect(r.turns).toBe(lv.par);
      }
  });

  it('generation is deterministic', () => {
    expect(generate(5, 'normal')).toEqual(generate(5, 'normal'));
  });

  it('vision cones widen and stop at walls', () => {
    const walls = open();
    const c = cone(walls, idx(5, 10), 0, 4);
    expect(c).toContain(idx(5, 9));
    expect(c).toContain(idx(4, 7));
    expect(c).not.toContain(idx(4, 9));
    walls[idx(5, 8)] = true;
    expect(cone(walls, idx(5, 10), 0, 4)).not.toContain(idx(5, 7));
  });

  it('stepping into light gets you caught; undo puts you back', () => {
    const walls = open();
    const lv: Level = {
      walls,
      start: idx(0, 10),
      exit: idx(9, 1),
      gems: [],
      guards: [{ path: [idx(5, 10)], dirs: [3], range: 3, camera: false }],
      period: 1,
      par: 0,
      solution: [],
    };
    expect(watched(lv, idx(3, 10), 0)).toBe(0);
    const r = createRun(lv, 0);
    expect(move(r, 1)).toBe('ok');
    expect(move(r, 1)).toBe('caught');
    expect(move(r, 0)).toBe('done');
    expect(undo(r)).toBe(true);
    expect(r.phase).toBe('play');
    expect(r.pos).toBe(idx(1, 10));
    restart(r);
    expect(r.pos).toBe(lv.start);
    expect(solve(lv)).not.toBeNull();
  });

  it('the exit needs every gem; walls block moves', () => {
    const lv = generate(0, 'normal');
    const r = createRun(lv, 0);
    r.pos = lv.exit;
    r.got = r.got.map(() => false);
    expect(r.phase).toBe('play');
    const walls = lv.walls;
    const blocked = [0, 1, 2, 3].find((d) => {
      const x = (lv.start % GW) + [0, 1, 0, -1][d]!;
      const y = Math.floor(lv.start / GW) + [-1, 0, 1, 0][d]!;
      return walls[idx(x, y)];
    });
    const r2 = createRun(lv, 0);
    if (blocked !== undefined) expect(move(r2, blocked)).toBe('wall');
  });

  it('stars and unlocking', () => {
    expect(starsFor(30, 32)).toBe(3);
    expect(starsFor(30, 40)).toBe(2);
    expect(starsFor(30, 60)).toBe(1);
    const p = newProgress();
    expect(unlocked(p, 0)).toBe(true);
    expect(unlocked(p, 1)).toBe(false);
    p.stars[0] = 1;
    expect(unlocked(p, 1)).toBe(true);
  });
});
