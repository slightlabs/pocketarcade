import { describe, expect, it } from 'vitest';
import { act, at, LEVELS, newCareer, newState, now, rewind, score, settle, simulate, undo, unlockedTo, type Level, type Move } from './logic';

const SOLUTIONS = [
  'RRRRRR',
  'RR / DRRRRURR',
  'RRRDRRRDD',
  'DDLLLLUUUU / UUUUUUDDLLUU',
  'LLLL / RRRR / UUUDDDD',
  'DR / DRRRRRR / UDRRRRDDD',
  'RR / DRRRRRRDLLDD',
  'DDD / UDRRRURRR',
  'DDR / DRRRRURRDDLLDDDLLLRRRRRRR',
  'DD / RRRRRRRR / RRRRDDRRRRDD',
  'UULLLLDDDDD / UUUDDDDDDDDDD',
  'DDLLLLLLLL / ULLUULLUULLLL',
];

/** Can one self alone reach the exit (no help from the past)? */
function soloReachable(lv: Level): boolean {
  const seen = new Set<string>();
  let layer: Move[][] = [[]];
  for (let t = 0; t < lv.turns; t++) {
    const next: Move[][] = [];
    for (const p of layer)
      for (const m of ['U', 'D', 'L', 'R'] as Move[]) {
        const p2 = [...p, m];
        const f = simulate(lv, [p2], p2.length).at(-1)!;
        const me = f.bodies[0]!;
        if (at(lv, me.x, me.y) === 'E') return true;
        const k = `${me.x},${me.y},${f.crates.map((c) => `${c.x}:${c.y}`).join()}`;
        if (!seen.has(k)) {
          seen.add(k);
          next.push(p2);
        }
      }
    layer = next;
  }
  return false;
}

describe('Afterself', () => {
  it('every room is solvable within its loops and turns', () => {
    expect(SOLUTIONS).toHaveLength(LEVELS.length);
    SOLUTIONS.forEach((sol, i) => {
      const lv = LEVELS[i]!;
      const loops = sol.split(' / ');
      expect(loops.length).toBeLessThanOrEqual(lv.loops);
      const s = newState(i);
      loops.forEach((l, k) => {
        for (const m of l) act(s, m as Move);
        if (k < loops.length - 1) {
          if (s.cur.length) rewind(s);
        }
      });
      expect(s.over, `room ${i + 1}`).toBe('won');
    });
  });

  it('rooms that give you extra selves cannot be solved alone', () => {
    LEVELS.forEach((lv, i) => {
      if (lv.loops > 1) expect(soloReachable(lv), `room ${i + 1}`).toBe(false);
    });
  });

  it('past selves replay their moves and hold doors open from their plates', () => {
    const s = newState(1);
    act(s, 'R');
    act(s, 'R');
    expect(rewind(s)).toBe('rewind');
    expect(now(s).bodies).toHaveLength(2);
    act(s, 'W');
    act(s, 'W');
    expect(now(s).open[0]).toBe(true);
    expect(now(s).bodies[0]).toEqual({ x: 3, y: 1 });
  });

  it('walls and closed doors block; running out of loops loses; undo steps back', () => {
    const s = newState(1);
    expect(act(s, 'U')).toBe('bump');
    act(s, 'D');
    act(s, 'R');
    act(s, 'R');
    expect(act(s, 'R')).toBe('bump'); // door A closed
    expect(rewind(s)).toBe('rewind');
    expect(rewind(s)).toBe('lost');
    undo(s);
    expect(s.over).toBeNull();
    expect(s.past).toHaveLength(1);
  });

  it('crates can be pushed onto plates and hold them', () => {
    const s = newState(2);
    for (const m of 'RRR') act(s, m as Move);
    expect(now(s).open[0]).toBe(true);
  });

  it('solving unlocks the next room and clean solves score more', () => {
    const c = newCareer();
    const s = newState(0);
    for (const m of 'RRRRRR') act(s, m as Move);
    settle(c, s, true);
    expect(unlockedTo(c)).toBe(1);
    expect(score(c)).toBe(150);
  });
});
