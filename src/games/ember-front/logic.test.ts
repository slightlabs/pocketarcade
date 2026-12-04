import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import {
  apply,
  armies,
  battleScore,
  COLS,
  cpuAction,
  createBattle,
  legalActions,
  moves,
  ROWS,
  targets,
  unitAt,
  type EmberState,
  type Kind,
  type Side,
} from './logic';

/** An empty field with the given units. */
function field(units: [Side, Kind, number, number][], difficulty: EmberState['difficulty'] = 'normal'): EmberState {
  const s = createBattle(createRng(1), 1, difficulty);
  s.rocks.fill(false);
  s.units = units.map(([side, kind, c, r], i) => ({ id: i + 1, side, kind, c, r, hp: { guard: 3, archer: 2, runner: 2, spark: 1 }[kind] }));
  return s;
}

describe('Ember Front', () => {
  it('sets up both armies on their own halves, with more enemies later in the campaign', () => {
    for (let b = 1; b <= 8; b++) {
      const s = createBattle(createRng(b), b, 'normal');
      expect(s.units.filter((u) => u.side === 0)).toHaveLength(armies(b).you.length);
      expect(s.units.filter((u) => u.side === 1)).toHaveLength(armies(b).cpu.length);
      for (const u of s.units) {
        expect(u.side === 0 ? u.r >= ROWS - 2 : u.r <= 1).toBe(true);
        expect(s.rocks[u.r * COLS + u.c]).toBe(false);
      }
      expect(new Set(s.units.map((u) => `${u.c},${u.r}`)).size).toBe(s.units.length);
    }
    expect(armies(8).cpu.length).toBeGreaterThan(armies(1).cpu.length);
  });

  it('runners move two squares, others one; sparks also move diagonally', () => {
    const s = field([
      [0, 'runner', 2, 3],
      [0, 'guard', 0, 6],
      [0, 'spark', 4, 6],
    ]);
    expect(moves(s, s.units[0]!)).toHaveLength(1 + 4 + 8);
    expect(moves(s, s.units[1]!)).toHaveLength(1 + 2);
    expect(moves(s, s.units[2]!)).toHaveLength(1 + 3);
  });

  it('archers shoot 2–3 squares away along a clear line, never point-blank', () => {
    const s = field([
      [0, 'archer', 2, 5],
      [1, 'guard', 2, 3],
      [1, 'guard', 3, 5],
    ]);
    const a = s.units[0]!;
    expect(targets(s, a, 2, 5)).toEqual([{ c: 2, r: 3 }]);
    s.rocks[4 * COLS + 2] = true;
    expect(targets(s, a, 2, 5)).toEqual([]);
  });

  it('a spark burst hurts everything around it and uses the spark up', () => {
    const s = field([
      [0, 'spark', 2, 4],
      [1, 'guard', 2, 3],
      [1, 'runner', 3, 3],
      [0, 'guard', 1, 5],
      [1, 'archer', 0, 0],
    ]);
    const burst = legalActions(s).find((a) => a.burst && a.to.c === 2 && a.to.r === 4)!;
    expect(burst).toBeTruthy();
    apply(s, burst);
    expect(unitAt(s, 2, 4)).toBeUndefined();
    expect(unitAt(s, 2, 3)!.hp).toBe(1);
    expect(unitAt(s, 3, 3)).toBeUndefined();
    expect(unitAt(s, 1, 5)!.hp).toBe(1); // friendly fire
    expect(s.turn).toBe(1);
  });

  it('reaching the enemy back row wins', () => {
    const s = field([
      [0, 'runner', 2, 2],
      [1, 'guard', 4, 6],
    ]);
    const a = legalActions(s).find((x) => x.to.r === 0)!;
    apply(s, a);
    expect(s.winner).toBe(0);
    expect(s.reason).toBe('breakthrough');
  });

  it('defeating every enemy wins', () => {
    const s = field([
      [0, 'guard', 2, 3],
      [1, 'spark', 2, 2],
    ]);
    apply(s, legalActions(s).find((a) => a.attack)!);
    expect(s.winner).toBe(0);
    expect(s.reason).toBe('rout');
    expect(battleScore(s)).toBeGreaterThan(0);
  });

  it('the computer takes a free win and blocks an obvious breakthrough', () => {
    const win = field([
      [1, 'runner', 1, 4],
      [0, 'guard', 4, 0],
    ]);
    win.turn = 1;
    const a = cpuAction(win, createRng(1))!;
    apply(win, a);
    expect(win.winner).toBe(1);

    // Your runner is two squares from the back row; the computer's guard can strike it.
    const block = field([
      [0, 'runner', 2, 2],
      [1, 'guard', 2, 1],
      [1, 'archer', 0, 0],
    ]);
    block.turn = 1;
    block.units[0]!.hp = 1;
    apply(block, cpuAction(block, createRng(2))!);
    expect(unitAt(block, 2, 2)).toBeUndefined();
  });

  it('harder levels beat a random player more convincingly, and battles always end', { timeout: 30_000 }, () => {
    for (const d of ['easy', 'normal'] as const) {
      let wins = 0;
      for (let seed = 1; seed <= 6; seed++) {
        const rng = createRng(seed);
        const s = createBattle(rng, 1, d);
        while (s.winner === null) {
          const acts = legalActions(s);
          if (s.turn === 0) apply(s, acts[Math.floor(rng() * acts.length)]!);
          else apply(s, cpuAction(s, rng)!);
        }
        if (s.winner === 1) wins++;
      }
      expect(wins).toBeGreaterThanOrEqual(d === 'easy' ? 4 : 5);
    }
  });
});
