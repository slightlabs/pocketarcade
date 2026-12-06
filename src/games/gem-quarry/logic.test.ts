import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import {
  canMove,
  createQuarryState,
  playTurn,
  POINTS_PER_BREAK,
  POINTS_PER_HIT,
  POINTS_PER_LEVEL,
  SETTINGS,
  slide,
  spawnGem,
  spawnStone,
} from './logic';

// Fixtures use a 4-wide board for readability; the game uses 5.
const board4 = (...first: number[]) => [...first, ...new Array(16 - first.length).fill(0)];

describe('gem quarry logic', () => {
  it('slides gems to the edge and fuses equal ones', () => {
    const r = slide(board4(0, 1, 0, 1), 4, 'left');
    expect(r.board.slice(0, 4)).toEqual([2, 0, 0, 0]);
    expect(r.gained).toBe(POINTS_PER_LEVEL * 2);
    expect(r.fused).toEqual([0]);
  });

  it('fuses each gem at most once per move', () => {
    expect(slide(board4(2, 2, 2, 2), 4, 'left').board.slice(0, 4)).toEqual([3, 3, 0, 0]);
    expect(slide(board4(1, 1, 1, 0), 4, 'right').board.slice(0, 4)).toEqual([0, 0, 1, 2]);
  });

  it('keeps stones in place and stops gems against them', () => {
    const r = slide(board4(0, -2, 0, 1), 4, 'left');
    expect(r.board.slice(0, 4)).toEqual([0, -2, 1, 0]);
    expect(r.moved).toBe(true);
  });

  it('does not fuse gems across a stone', () => {
    const r = slide(board4(1, -2, 1, 0), 4, 'left');
    expect(r.board.slice(0, 4)).toEqual([1, -2, 1, 0]);
    expect(r.moved).toBe(false);
  });

  it('cracks a stone beside a fusion and breaks it on the last hit', () => {
    const hit = slide(board4(-2, 0, 1, 1), 4, 'left');
    expect(hit.board.slice(0, 4)).toEqual([-1, 2, 0, 0]);
    expect(hit.cracked).toEqual([0]);
    expect(hit.broken).toEqual([]);
    expect(hit.gained).toBe(POINTS_PER_LEVEL * 2 + POINTS_PER_HIT);

    const smash = slide(board4(-1, 0, 1, 1), 4, 'left');
    expect(smash.board.slice(0, 4)).toEqual([0, 2, 0, 0]);
    expect(smash.broken).toEqual([0]);
    expect(smash.cracked).toEqual([]);
    expect(smash.gained).toBe(POINTS_PER_LEVEL * 2 + POINTS_PER_HIT + POINTS_PER_BREAK);
  });

  it('hits stones above and below a fusion too', () => {
    const b = board4();
    b[4] = -2; // left wall, so the fusion lands in cell 5
    b[1] = -2; // above cell 5
    b[9] = -2; // below cell 5
    b[6] = 1;
    b[7] = 1;
    const r = slide(b, 4, 'left');
    expect(r.board[5]).toBe(2);
    expect([...r.cracked].sort((x, y) => x - y)).toEqual([1, 4, 9]);
  });

  it('lets two fusions break a two-hit stone in one move', () => {
    const b = board4();
    b[5] = -2;
    b[6] = 1;
    b[7] = 1; // row 1 fuses into cell 6, right of the stone
    b[0] = -9;
    b[2] = 1;
    b[3] = 1; // row 0 fuses into cell 1, above the stone
    const r = slide(b, 4, 'left');
    expect(r.board[1]).toBe(2);
    expect(r.board[6]).toBe(2);
    expect(r.board[5]).toBe(0);
    expect(r.broken).toEqual([5]);
    expect(r.cracked).toEqual([0]);
  });

  it('knows when no move can change the board', () => {
    const full = [1, 2, 1, 2, 2, 1, 2, 1, 1, 2, 1, 2, 2, 1, 2, 1];
    expect(canMove(full, 4)).toBe(false);
    // An empty corner walled in by stones can't be reached either.
    const walled = [0, -2, 1, 2, -2, 1, 2, 1, 1, 2, 1, 2, 2, 1, 2, 1];
    expect(canMove(walled, 4)).toBe(false);
    walled[2] = 0;
    expect(canMove(walled, 4)).toBe(true);
  });

  it('spawns gems and stones only into empty cells', () => {
    const rng = createRng(7);
    const b = [1, -2, 1, 0];
    expect(spawnStone(b, 2, rng)).toBe(3);
    expect(b[3]).toBe(-2);
    expect(spawnGem(b, rng)).toBe(-1);
  });

  it('drops a stone every few moves, by difficulty', () => {
    for (const level of ['easy', 'normal', 'hard'] as const) {
      const rng = createRng(11);
      const s = createQuarryState(level, rng);
      const every = SETTINGS[level].every;
      let turns = 0;
      let firstStone = -1;
      const dirs = ['left', 'up', 'right', 'down'] as const;
      for (let i = 0; i < 200 && firstStone < 0 && !s.over; i++) {
        const r = playTurn(s, dirs[i % 4]!, rng);
        if (!r) continue;
        turns++;
        if (r.stone >= 0) firstStone = r.stone;
      }
      expect(turns).toBe(every);
      expect(s.board[firstStone]).toBe(-SETTINGS[level].hits);
      expect(s.untilStone).toBe(every);
    }
  });

  it('plays a turn: slide, score, spawn; ignores moves that change nothing', () => {
    const rng = createRng(3);
    const s = createQuarryState('normal', rng);
    expect(s.board.filter(Boolean)).toHaveLength(2);
    s.board = [1, 2, ...new Array(23).fill(0)];
    expect(playTurn(s, 'left', rng)).toBeNull();
    const r = playTurn(s, 'right', rng)!;
    expect(r.spawned).toBeGreaterThanOrEqual(0);
    expect(s.board.filter(Boolean)).toHaveLength(3);
    expect(s.untilStone).toBe(SETTINGS.normal.every - 1);
  });

  it('ends the run when the board locks up', () => {
    const rng = createRng(5);
    const s = createQuarryState('easy', rng, 2);
    s.board = [5, 0, 3, 4];
    const r = playTurn(s, 'right', rng);
    expect(r?.spawned).toBe(0);
    expect(s.over).toBe(true);
    expect(playTurn(s, 'left', rng)).toBeNull();
  });
});
