import { describe, expect, it } from 'vitest';
import { away, canWall, create, LEVELS, play, starsFor, steps, think, type State } from './logic';
import { STRINGS } from './strings';

const duel = (level: number, seed: number, depth: number): State => {
  const s = create(level, seed);
  while (s.winner === null) expect(play(s, s.turn === 0 ? think(s, depth) : think(s, s.lv.depth, s.lv.slip))).toBe(true);
  return s;
};

describe('stonewall', () => {
  it('names every level in both languages', () => {
    for (const s of Object.values(STRINGS)) expect(new Set(s.names).size).toBe(LEVELS.length);
  });
  it.each(LEVELS.map((_, i) => [i + 1]))('level %i can be won by good play', (n) => {
    const won = [1, 2, 3, 4, 5, 6, 7, 8].some((seed) => {
      const s = duel(n - 1, seed, n === 12 ? 3 : 2);
      return s.winner === 0 && starsFor(s) >= 1;
    });
    expect(won).toBe(true);
  }, 60_000);
  it('never lets a wall close the last way through', () => {
    const s = create(0, 1);
    // Flat walls across a 5-wide board leave one gap, on the right.
    expect(play(s, { wall: 1, at: 4 })).toBe(true);
    s.turn = 0;
    expect(play(s, { wall: 1, at: 6 })).toBe(true);
    s.turn = 0;
    expect(canWall(s, 1, 7)).toBe(false); // overlaps
    expect(canWall(s, 2, 3)).toBe(false); // would shut the rival in above the line
    expect(canWall(s, 2, 7)).toBe(true);
    expect(away(s, 0)).toBeGreaterThan(4);
    for (let at = 0; at < 16; at++) for (const w of [1, 2] as const) if (canWall(s, w, at)) {
      const t = { ...s, shut: s.shut.slice(), walls: s.walls.slice(), pos: [...s.pos] as [number, number], left: [...s.left] as [number, number] };
      play(t, { wall: w, at });
      expect(away(t, 0)).toBeGreaterThanOrEqual(0);
      expect(away(t, 1)).toBeGreaterThanOrEqual(0);
    }
  });
  it('jumps over the other pawn, and sideways when a wall is behind it', () => {
    const s = create(0, 1);
    s.pos = [17, 12];
    expect(steps(s).sort((a, b) => a - b)).toEqual([7, 16, 18, 22]);
    play(s, { wall: 1, at: 5 });
    s.turn = 0;
    expect(steps(s).sort((a, b) => a - b)).toEqual([11, 13, 16, 18, 22]);
  });
  it('refuses illegal moves', () => {
    const s = create(0, 1);
    expect(play(s, { to: 2 })).toBe(false);
    s.left[0] = 0;
    expect(play(s, { wall: 1, at: 0 })).toBe(false);
  });
});
