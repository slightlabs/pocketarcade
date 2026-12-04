import { describe, expect, it } from 'vitest';
import { LEVELS, type LevelDef } from './levels';
import {
  createLeapState,
  GRAVITY,
  JUMP_V,
  loadLevel,
  POINTS_CLEAR,
  POINTS_LIFE,
  POINTS_SPARK,
  POINTS_STOMP,
  pressJump,
  releaseJump,
  ROWS,
  SPRING_V,
  stepLeap,
  TILE,
  type LeapEvent,
  type LeapState,
} from './logic';

const DT = 1 / 120;
const run = (s: LeapState, seconds: number, each?: (s: LeapState) => void): LeapEvent[] => {
  const out: LeapEvent[] = [];
  for (let t = 0; t < seconds; t += DT) {
    each?.(s);
    out.push(...stepLeap(s, DT));
  }
  return out;
};

/** A tiny test level: rows of text, bottom two rows ground unless given. */
function custom(rows: string[]): LeapState {
  const s = createLeapState();
  const level: LevelDef = { name: 'Test', rows };
  LEVELS.push(level);
  loadLevel(s, LEVELS.length - 1);
  LEVELS.pop();
  return s;
}
const flat = (mid: string[] = []) => {
  const w = 30;
  const pad = (r: string) => r.padEnd(w, ' ');
  const top = Array.from({ length: ROWS - 2 - mid.length }, () => ' '.repeat(w));
  return [...top, ...mid.map(pad), '#'.repeat(w), '#'.repeat(w)];
};

describe('lumo leap levels', () => {
  it('every level is 10 rows of equal width with one start and one beacon', () => {
    for (const l of LEVELS) {
      expect(l.rows).toHaveLength(ROWS);
      const w = l.rows[0]!.length;
      l.rows.forEach((r) => expect(r.length).toBe(w));
      const all = l.rows.join('');
      expect(all.split('S').length - 1).toBe(1);
      expect(all.split('F').length - 1).toBe(1);
      expect(all).toMatch(/^[ #=\-?*^ogwSKF]+$/);
    }
  });

  it('every level can be finished within the jump limits', () => {
    // Conservative envelope from the physics: ~3 tiles up, ~4 across at the
    // same height (3 when climbing), more when falling or on a spring.
    const SOLID = '#=?*';
    for (const l of LEVELS) {
      const g = l.rows;
      const w = g[0]!.length;
      const cells: [number, number][] = [];
      for (let x = 0; x < w; x++)
        for (let y = 0; y < ROWS - 1; y++) {
          const below = g[y + 1]![x]!;
          if (' oSKFgw'.includes(g[y]![x]!) && (SOLID.includes(below) || below === '-')) cells.push([x, y]);
        }
      const find = (c: string) => {
        const y = g.findIndex((r) => r.includes(c));
        return `${g[y]!.indexOf(c)},${y}`;
      };
      const seen = new Set([find('S')]);
      const todo = [find('S')];
      while (todo.length) {
        const [x, y] = todo.pop()!.split(',').map(Number) as [number, number];
        const spring = g[y + 1]![x] === '*';
        for (const [nx, ny] of cells) {
          const k = `${nx},${ny}`;
          if (seen.has(k)) continue;
          const dx = Math.abs(nx - x);
          const up = y - ny;
          const fall = -up;
          const base = up <= 1 ? (spring ? 5 : 4) : spring ? 4 : 3;
          const maxDx = base + (fall >= 2 ? 1 : 0) + (fall >= 4 ? 1 : 0);
          if (up <= (spring ? 6 : 3) && dx <= maxDx) {
            seen.add(k);
            todo.push(k);
          }
        }
      }
      expect(seen.has(find('F')), l.name).toBe(true);
    }
  });

  it('the physics really does allow those limits', () => {
    const height = (JUMP_V * JUMP_V) / (2 * GRAVITY);
    expect(height / TILE).toBeGreaterThan(3.1);
    expect((SPRING_V * SPRING_V) / (2 * GRAVITY) / TILE).toBeGreaterThan(6.1);
    // Same-height jump distance at full run speed (190 px/s) covers 4 tiles.
    expect(((2 * JUMP_V) / GRAVITY) * 190).toBeGreaterThan(4 * TILE - 8);
  });
});

describe('lumo leap physics', () => {
  it('lands on the ground and stays there', () => {
    const s = custom(flat(['  S']));
    run(s, 0.5);
    expect(s.player.onGround).toBe(true);
    expect(s.player.y + s.player.h).toBeCloseTo(8 * TILE);
  });

  it('runs right while the key is held and brakes after', () => {
    const s = custom(flat(['  S']));
    run(s, 0.3);
    const x0 = s.player.x;
    s.keys.right = true;
    run(s, 0.5);
    expect(s.player.x).toBeGreaterThan(x0 + 50);
    s.keys.right = false;
    run(s, 0.5);
    expect(s.player.vx).toBe(0);
  });

  it('a held jump goes higher than a tapped one', () => {
    const peak = (hold: boolean) => {
      const s = custom(flat(['  S']));
      run(s, 0.3);
      const ground = s.player.y;
      pressJump(s);
      let top = ground;
      run(s, 0.8, (st) => {
        if (!hold && st.time > 0.36) releaseJump(st);
        top = Math.min(top, st.player.y);
      });
      return ground - top;
    };
    expect(peak(true)).toBeGreaterThan(3 * TILE);
    expect(peak(false)).toBeLessThan(peak(true) * 0.75);
    expect(peak(false)).toBeGreaterThan(TILE); // a tap still clears one block
  });

  it('a jump pressed just before landing still happens (buffer)', () => {
    const s = custom(flat(['  S']));
    run(s, 0.3);
    pressJump(s);
    run(s, 0.3);
    // Falling now; press shortly before touching down.
    let jumps = 0;
    run(s, 1.2, (st) => {
      if (st.player.vy > 300 && st.player.y + st.player.h > 8 * TILE - 12 && jumps === 0) {
        pressJump(st);
        jumps = 1;
      }
    });
    expect(jumps).toBe(1);
  });

  it('you can jump up through a ledge and stand on it', () => {
    const s = custom(flat(['  ----', '', '  S']));
    run(s, 0.3);
    pressJump(s);
    run(s, 1.2);
    expect(s.player.onGround).toBe(true);
    expect(s.player.y + s.player.h).toBeCloseTo(5 * TILE);
  });

  it('springs launch you much higher', () => {
    const s = custom(flat(['  S*']));
    run(s, 0.3);
    // Drop straight onto the spring.
    s.player.x = 3 * TILE + 6;
    s.player.y = 4 * TILE;
    s.player.vy = 0;
    const events = run(s, 0.6);
    expect(events).toContain('spring');
    let top = s.player.y;
    run(s, 0.6, (st) => (top = Math.min(top, st.player.y)));
    expect(7 * TILE - top).toBeGreaterThan(5 * TILE);
  });

  it('collects sparks and bumps spark boxes from below', () => {
    const s = custom(flat(['  ?', '', '  So']));
    run(s, 0.3);
    s.keys.right = true;
    run(s, 0.3);
    expect(s.sparks).toBe(1);
    s.keys.right = false;
    s.player.x = 2 * TILE + 6;
    pressJump(s);
    const events = run(s, 0.6);
    expect(events).toContain('bump');
    expect(s.sparks).toBe(2);
    expect(s.score).toBe(2 * POINTS_SPARK);
    expect(s.grid[5]![2]).toBe('u');
  });
});

describe('lumo leap enemies and lives', () => {
  it('stomping an enemy scores and bounces you', () => {
    const s = custom(flat(['  S  g']));
    run(s, 0.2);
    s.player.x = s.enemies[0]!.x;
    s.player.y = s.enemies[0]!.y - 40;
    s.player.vy = 200;
    const events = run(s, 0.2);
    expect(events).toContain('stomp');
    expect(s.score).toBe(POINTS_STOMP);
    expect(s.player.vy).toBeLessThan(0);
  });

  it('walking into an enemy costs a life and respawns you at the start', () => {
    const s = custom(flat(['  S   g']));
    run(s, 0.8); // spawn grace ends
    const lives = s.lives;
    s.keys.right = true;
    const events = run(s, 3);
    expect(events).toContain('hurt');
    expect(s.lives).toBe(lives - 1);
    expect(s.phase).toBe('play');
  });

  it('falling into a pit respawns you at the last lantern', () => {
    const s = custom(['', '', '', '', '', '', '', '  S K   ', '########   ######', '########   ######'].map((r) => r.padEnd(17, ' ')));
    s.keys.right = true;
    run(s, 0.6);
    expect(s.checkpoint).toBe(4);
    const events = run(s, 2.5, (st) => {
      if (st.phase === 'dying') st.keys.right = false;
    });
    expect(events).toContain('hurt');
    expect(Math.round(s.player.x / TILE)).toBe(4);
  });

  it('running out of lives ends the game', () => {
    const s = createLeapState('hard');
    expect(s.lives).toBe(2);
    s.lives = 1;
    s.player.y = ROWS * TILE + 100;
    const events = run(s, 2);
    expect(events).toContain('over');
    expect(s.phase).toBe('over');
  });

  it('reaching the beacon clears the world and loads the next', () => {
    const s = createLeapState();
    const beacon = LEVELS[0]!.rows.findIndex((r) => r.includes('F'));
    const fx = LEVELS[0]!.rows[beacon]!.indexOf('F');
    s.player.x = fx * TILE + 6;
    s.player.y = beacon * TILE + 4;
    const events = run(s, 2);
    expect(events).toContain('clear');
    expect(events).toContain('level');
    expect(s.levelIndex).toBe(1);
    expect(s.score).toBe(POINTS_CLEAR);
  });

  it('clearing the last world wins, with a bonus for lives left', () => {
    const s = createLeapState('easy', LEVELS.length - 1);
    const last = LEVELS[LEVELS.length - 1]!;
    const y = last.rows.findIndex((r) => r.includes('F'));
    s.player.x = last.rows[y]!.indexOf('F') * TILE + 6;
    s.player.y = y * TILE + 4;
    const events = run(s, 2);
    expect(events).toContain('won');
    expect(s.score).toBe(POINTS_CLEAR + POINTS_LIFE * 5);
  });

  it('difficulty sets lives', () => {
    expect([createLeapState('easy').lives, createLeapState().lives, createLeapState('hard').lives]).toEqual([5, 3, 2]);
  });
});
