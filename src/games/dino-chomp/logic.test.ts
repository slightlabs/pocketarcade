import { describe, expect, it } from 'vitest';
import { LEVELS, type LevelDef } from './levels';
import { STRINGS } from './strings';
import {
  chomp,
  createDinoState,
  GRAVITY,
  JUMP_V,
  jumpSpeed,
  loadLevel,
  POINTS_CLEAR,
  POINTS_LIFE,
  POINTS_ROBOT,
  POINTS_SQUASH,
  POINTS_STAR,
  pressJump,
  releaseJump,
  ROWS,
  SPRING_V,
  stepDino,
  TILE,
  type DinoEvent,
  type DinoState,
} from './logic';

const DT = 1 / 120;
const run = (s: DinoState, seconds: number, each?: (s: DinoState) => void): DinoEvent[] => {
  const out: DinoEvent[] = [];
  for (let t = 0; t < seconds; t += DT) {
    each?.(s);
    out.push(...stepDino(s, DT));
  }
  return out;
};

function custom(rows: string[], gravity?: number): DinoState {
  const s = createDinoState();
  const level: LevelDef = { name: 'Test', world: 0, rows, gravity };
  LEVELS.push(level);
  loadLevel(s, LEVELS.length - 1);
  LEVELS.pop();
  return s;
}
const flat = (mid: string[] = [], gravity?: number) => {
  const w = 30;
  const pad = (r: string) => r.padEnd(w, ' ');
  const top = Array.from({ length: ROWS - 2 - mid.length }, () => ' '.repeat(w));
  return custom([...top, ...mid.map(pad), '#'.repeat(w), '#'.repeat(w)], gravity);
};

describe('dino chomp worlds', () => {
  it('four worlds of three stages each, in order, with light gravity only in space', () => {
    expect(LEVELS).toHaveLength(12);
    expect(LEVELS.map((l) => l.world)).toEqual([0, 0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3]);
    for (const l of LEVELS) expect(l.gravity !== undefined && l.gravity < 1).toBe(l.world === 3);
    expect(STRINGS.en.levels).toEqual(LEVELS.map((l) => l.name));
    expect(STRINGS.es.levels).toHaveLength(LEVELS.length);
    expect(STRINGS.zh.levels).toHaveLength(LEVELS.length);
  });

  it('every stage has a checkpoint nest', () => {
    for (const l of LEVELS) expect(l.rows.join('').includes('K'), l.name).toBe(true);
  });

  it('every world is 10 rows of equal width with one start and one trophy', () => {
    for (const l of LEVELS) {
      expect(l.rows).toHaveLength(ROWS);
      const w = l.rows[0]!.length;
      l.rows.forEach((r) => expect(r.length).toBe(w));
      const all = l.rows.join('');
      expect(all.split('S').length - 1).toBe(1);
      expect(all.split('T').length - 1).toBe(1);
      expect(all).toMatch(/^[ #=\-c?*^~oSKTbrmpva]+$/);
    }
  });

  it('every world can be finished within the jump limits', () => {
    // Conservative envelope: ~3 tiles up, ~4 across at the same height (3 when
    // climbing), more when falling or on a mushroom pad. Crates count as floor.
    const SOLID = '#=?*c';
    for (const l of LEVELS) {
      const g = l.rows;
      const w = g[0]!.length;
      const cells: [number, number][] = [];
      for (let x = 0; x < w; x++)
        for (let y = 0; y < ROWS - 1; y++) {
          const below = g[y + 1]![x]!;
          if (' oSKTbrmpva'.includes(g[y]![x]!) && (SOLID.includes(below) || below === '-')) cells.push([x, y]);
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
      expect(seen.has(find('T')), l.name).toBe(true);
    }
  });

  it('the physics allows those limits in every world', () => {
    for (const gravity of [1, ...LEVELS.map((l) => l.gravity ?? 1)]) {
      const g = GRAVITY * gravity;
      const v = jumpSpeed(gravity);
      expect((v * v) / (2 * g) / TILE).toBeGreaterThan(3.1);
      expect(((SPRING_V * SPRING_V * gravity) / (2 * g)) / TILE).toBeGreaterThan(6.1);
      expect(((2 * v) / g) * 190).toBeGreaterThan(4 * TILE - 8);
    }
    expect(jumpSpeed(1)).toBe(JUMP_V);
  });
});

describe('dino chomp moves', () => {
  it('lands on the ground and runs while a key is held', () => {
    const s = flat(['  S']);
    run(s, 0.5);
    expect(s.player.onGround).toBe(true);
    expect(s.player.y + s.player.h).toBeCloseTo(8 * TILE);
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
      const s = flat(['  S']);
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
  });

  it('jumps in space reach the same height but stay up longer', () => {
    const flight = (gravity?: number) => {
      const s = flat(['  S'], gravity);
      run(s, 0.6);
      const ground = s.player.y;
      pressJump(s);
      let top = ground;
      let air = 0;
      run(s, 2, (st) => {
        top = Math.min(top, st.player.y);
        if (!st.player.onGround) air += DT;
      });
      return { height: ground - top, air };
    };
    const earth = flight();
    const space = flight(0.55);
    expect(space.height).toBeCloseTo(earth.height, -1);
    expect(space.air).toBeGreaterThan(earth.air * 1.25);
  });

  it('chomp bites on the ground and spins in the air, once per jump', () => {
    const s = flat(['  S']);
    run(s, 0.4);
    expect(chomp(s)).toBe('bite');
    expect(s.player.bite).toBeGreaterThan(0);
    expect(chomp(s)).toBeNull(); // still chewing
    run(s, 0.4);
    pressJump(s);
    run(s, 0.15);
    expect(chomp(s)).toBe('spin');
    run(s, 0.1);
    expect(s.player.vy).toBeLessThanOrEqual(90); // the spin slows the fall
    run(s, 0.5);
    expect(chomp(s)).toBeNull(); // only one spin per jump
    run(s, 1);
    expect(s.player.onGround).toBe(true);
    pressJump(s);
    run(s, 0.15);
    expect(chomp(s)).toBe('spin'); // landing gives it back
  });

  it('a bite opens a crate for a star', () => {
    const s = flat(['  Sc']);
    run(s, 0.4);
    chomp(s);
    const events = run(s, 0.1);
    expect(events).toContain('crate');
    expect(s.grid[7]![3]).toBe(' ');
    expect(s.stars).toBe(1);
  });

  it('collects stars and bumps egg blocks from below', () => {
    const s = flat(['  ?', '', '  So']);
    run(s, 0.3);
    s.keys.right = true;
    run(s, 0.3);
    expect(s.stars).toBe(1);
    s.keys.right = false;
    s.player.x = 2 * TILE + 4;
    pressJump(s);
    const events = run(s, 0.6);
    expect(events).toContain('bump');
    expect(s.stars).toBe(2);
    expect(s.score).toBe(2 * POINTS_STAR);
  });

  it('mushroom pads bounce you high', () => {
    const s = flat(['  S*']);
    run(s, 0.3);
    s.player.x = 3 * TILE + 4;
    s.player.y = 4 * TILE;
    s.player.vy = 0;
    const events = run(s, 0.6);
    expect(events).toContain('spring');
    let top = s.player.y;
    run(s, 0.6, (st) => (top = Math.min(top, st.player.y)));
    expect(7 * TILE - top).toBeGreaterThan(5 * TILE);
  });
});

describe('dino chomp creatures and lives', () => {
  it('landing on a beetle squashes it', () => {
    const s = flat(['  S  b']);
    run(s, 0.2);
    const b = s.creatures[0]!;
    s.player.x = b.x;
    s.player.y = b.y - 40;
    s.player.vy = 200;
    const events = run(s, 0.2);
    expect(events).toContain('squash');
    expect(s.score).toBe(POINTS_SQUASH);
    expect(s.player.vy).toBeLessThan(0);
  });

  it('robots clank when you land on them, but a bite breaks them', () => {
    const s = flat(['  S     r']);
    run(s, 0.2);
    const r = s.creatures[0]!;
    s.player.x = r.x;
    s.player.y = r.y - 40;
    s.player.vy = 200;
    const events = run(s, 0.15);
    expect(events).toContain('clank');
    expect(events).not.toContain('squash');
    expect(s.score).toBe(0);
    // Stand just left of the robot facing it and bite.
    const t = flat(['  S r']);
    run(t, 0.9);
    t.player.facing = 1;
    t.player.x = t.creatures[0]!.x - t.player.w - 6;
    chomp(t);
    const bite = run(t, 0.1);
    expect(bite).toContain('chomp');
    expect(t.score).toBe(POINTS_ROBOT);
  });

  it('a spin knocks out a bird beside you', () => {
    const s = flat(['', '', '', '  S', '', '', '']);
    run(s, 0.2);
    s.creatures.push({ kind: 'bird', x: 0, y: 0, w: 26, h: 18, vx: 0, vy: 0, home: { x: 0, y: 0 }, t: 0, onGround: false, gone: null, how: null });
    run(s, 0.5);
    pressJump(s);
    run(s, 0.2);
    const bird = s.creatures[0]!;
    bird.home = { x: s.player.x + s.player.w + 4, y: s.player.y };
    bird.x = bird.home.x;
    bird.y = bird.home.y;
    s.player.invuln = 0;
    chomp(s);
    const events = run(s, 0.05);
    expect(events).toContain('chomp');
    expect(events).not.toContain('hurt');
  });

  it('walking into a creature costs a life and you start again', () => {
    const s = flat(['  S   b']);
    run(s, 0.8);
    const lives = s.lives;
    s.keys.right = true;
    const events = run(s, 3);
    expect(events).toContain('hurt');
    expect(s.lives).toBe(lives - 1);
    expect(s.phase).toBe('play');
  });

  it('fire hurts', () => {
    const s = flat(['  S ~~~~~']);
    run(s, 1.3);
    s.keys.right = true;
    expect(run(s, 1)).toContain('hurt');
  });

  it('falling into a pit sends you back to the last nest', () => {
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
    const s = createDinoState('hard');
    expect(s.lives).toBe(2);
    s.lives = 1;
    s.player.y = ROWS * TILE + 100;
    const events = run(s, 2);
    expect(events).toContain('over');
    expect(s.phase).toBe('over');
  });

  it('reaching the trophy clears the world and loads the next', () => {
    const s = createDinoState();
    const y = LEVELS[0]!.rows.findIndex((r) => r.includes('T'));
    s.player.x = LEVELS[0]!.rows[y]!.indexOf('T') * TILE + 4;
    s.player.y = y * TILE + 2;
    const events = run(s, 2.2);
    expect(events).toContain('clear');
    expect(events).toContain('level');
    expect(s.levelIndex).toBe(1);
    expect(s.score).toBe(POINTS_CLEAR);
  });

  it('clearing space wins, with a bonus for lives left', () => {
    const s = createDinoState('easy', LEVELS.length - 1);
    expect(s.gravity).toBeLessThan(1);
    const last = LEVELS[LEVELS.length - 1]!;
    const y = last.rows.findIndex((r) => r.includes('T'));
    s.player.x = last.rows[y]!.indexOf('T') * TILE + 4;
    s.player.y = y * TILE + 2;
    const events = run(s, 2.2);
    expect(events).toContain('won');
    expect(s.score).toBe(POINTS_CLEAR + POINTS_LIFE * 5);
  });

  it('difficulty sets lives', () => {
    expect([createDinoState('easy').lives, createDinoState().lives, createDinoState('hard').lives]).toEqual([5, 3, 2]);
  });
});
