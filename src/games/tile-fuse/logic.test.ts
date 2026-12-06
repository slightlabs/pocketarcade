import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import { canMove, canUndo, createFuseState, goalFor, playTurn, POINTS_PER_LEVEL, slide, spawn, undo, UNDOS } from './logic';

// Helpers use a 4-wide board for readable fixtures; the game uses 5.
const row = (...cells: number[]) => cells;

describe('tile fuse logic', () => {
  it('slides tiles to the edge', () => {
    const r = slide(row(0, 1, 0, 2, ...new Array(12).fill(0)), 4, 'left');
    expect(r.board.slice(0, 4)).toEqual([1, 2, 0, 0]);
    expect(r.moved).toBe(true);
    expect(r.gained).toBe(0);
  });

  it('fuses equal neighbours into the next level and scores', () => {
    const r = slide(row(1, 1, 0, 0, ...new Array(12).fill(0)), 4, 'left');
    expect(r.board.slice(0, 4)).toEqual([2, 0, 0, 0]);
    expect(r.gained).toBe(POINTS_PER_LEVEL * 2);
    expect(r.fused).toEqual([0]);
  });

  it('fuses each tile at most once per move', () => {
    const r = slide(row(2, 2, 2, 2, ...new Array(12).fill(0)), 4, 'left');
    expect(r.board.slice(0, 4)).toEqual([3, 3, 0, 0]);
    const r2 = slide(row(1, 1, 2, 0, ...new Array(12).fill(0)), 4, 'left');
    expect(r2.board.slice(0, 4)).toEqual([2, 2, 0, 0]);
  });

  it('fuses from the side tiles move towards', () => {
    const r = slide(row(1, 1, 1, 0, ...new Array(12).fill(0)), 4, 'right');
    expect(r.board.slice(0, 4)).toEqual([0, 0, 1, 2]);
  });

  it('slides vertically', () => {
    const b = new Array(16).fill(0);
    b[0] = 1;
    b[8] = 1;
    const up = slide(b, 4, 'up');
    expect(up.board[0]).toBe(2);
    const down = slide(b, 4, 'down');
    expect(down.board[12]).toBe(2);
  });

  it('reports no movement when nothing can slide', () => {
    const r = slide(row(1, 2, 0, 0, ...new Array(12).fill(0)), 4, 'left');
    expect(r.moved).toBe(false);
  });

  it('detects when no moves remain', () => {
    const full = [1, 2, 1, 2, 2, 1, 2, 1, 1, 2, 1, 2, 2, 1, 2, 1];
    expect(canMove(full, 4)).toBe(false);
    full[1] = 1; // now 1,1 adjacent
    expect(canMove(full, 4)).toBe(true);
  });

  it('spawns only into empty cells', () => {
    const rng = createRng(7);
    const b = [1, 1, 1, 0];
    expect(spawn(b, rng)).toBe(3);
    expect(b[3]).toBeGreaterThan(0);
    expect(spawn(b, rng)).toBe(-1);
  });

  it('plays a turn: slide, score, spawn', () => {
    const rng = createRng(3);
    const s = createFuseState(5, rng);
    expect(s.board.filter(Boolean)).toHaveLength(2);
    let turned = false;
    for (const dir of ['left', 'right', 'up', 'down'] as const) {
      const before = s.board.filter(Boolean).length;
      const r = playTurn(s, dir, rng);
      if (r) {
        turned = true;
        expect(r.spawned).toBeGreaterThanOrEqual(0);
        expect(s.board.filter(Boolean).length).toBe(before - r.fused.length + 1);
        break;
      }
    }
    expect(turned).toBe(true);
  });

  it('ignores moves that change nothing (no spawn)', () => {
    const rng = createRng(1);
    const s = createFuseState(4, rng);
    s.board = [1, 2, 0, 0, ...new Array(12).fill(0)];
    expect(playTurn(s, 'left', rng)).toBeNull();
    expect(s.board.filter(Boolean)).toHaveLength(2);
  });
});

describe('tile fuse goal, moves and undo', () => {
  it('sets a goal by board size', () => {
    expect([4, 5, 6].map(goalFor)).toEqual([11, 12, 13]);
    expect(createFuseState(4, createRng(1)).goal).toBe(11);
  });

  it('wins once on reaching the goal and keeps going', () => {
    const rng = createRng(2);
    const s = createFuseState(4, rng);
    s.board = [10, 10, ...new Array(14).fill(0)];
    s.goal = 11;
    const r = playTurn(s, 'left', rng)!;
    expect(r.reachedGoal).toBe(true);
    expect(s.won).toBe(true);
    expect(s.over).toBe(false);
    s.board = [11, 11, ...new Array(14).fill(0)];
    expect(playTurn(s, 'left', rng)!.reachedGoal).toBe(false);
    expect(s.highest).toBe(12);
  });

  it('counts moves and undoes the last one, one step at a time', () => {
    const rng = createRng(4);
    const s = createFuseState(4, rng);
    s.board = [1, 1, ...new Array(14).fill(0)];
    expect(canUndo(s)).toBe(false);
    playTurn(s, 'right', rng);
    expect(s.moves).toBe(1);
    expect(s.score).toBe(POINTS_PER_LEVEL * 2);
    expect(undo(s)).toBe(true);
    expect(s.board).toEqual([1, 1, ...new Array(14).fill(0)]);
    expect(s.score).toBe(0);
    expect(s.moves).toBe(0);
    expect(s.undosLeft).toBe(UNDOS - 1);
    expect(undo(s)).toBe(false); // only the last move
  });

  it('undoes a winning move back to not won', () => {
    const rng = createRng(6);
    const s = createFuseState(4, rng);
    s.board = [10, 10, ...new Array(14).fill(0)];
    playTurn(s, 'left', rng);
    expect(s.won).toBe(true);
    undo(s);
    expect(s.won).toBe(false);
  });

  it('runs out of undos and cannot undo after game over', () => {
    const rng = createRng(8);
    const s = createFuseState(4, rng);
    for (let i = 0; i < UNDOS; i++) {
      s.board = [1, 0, ...new Array(14).fill(0)];
      playTurn(s, 'right', rng);
      expect(undo(s)).toBe(true);
    }
    s.board = [1, 0, ...new Array(14).fill(0)];
    playTurn(s, 'right', rng);
    expect(undo(s)).toBe(false);

    // A 2×2 board that locks up after one move: [5,0,3,4] → right, a new tile fills cell 0.
    const t = createFuseState(2, rng);
    t.board = [5, 0, 3, 4];
    playTurn(t, 'right', rng);
    expect(t.over).toBe(true);
    expect(canUndo(t)).toBe(false);
  });
});
