import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import {
  canMove,
  createMergeState,
  emptyCells,
  maxTile,
  playMove,
  slide,
  spawn,
  undo,
  WIN_TILE,
  type Board,
} from './logic';

const board = (...rows: number[][]): Board => rows.flat();

describe('2048 slide', () => {
  it('slides and merges each line once per move', () => {
    const b = board(
      [2, 2, 4, 0],
      [4, 4, 8, 8],
      [2, 0, 2, 0],
      [0, 0, 0, 0],
    );
    const r = slide(b, 4, 'left');
    expect(r.board.slice(0, 4)).toEqual([4, 4, 0, 0]);
    expect(r.board.slice(4, 8)).toEqual([8, 16, 0, 0]);
    expect(r.board.slice(8, 12)).toEqual([4, 0, 0, 0]);
    expect(r.gained).toBe(4 + 8 + 16 + 4);
    expect(r.merged).toHaveLength(4);
    expect(r.moved).toBe(true);
  });

  it('never merges the same tile twice in one move', () => {
    const b = board([2, 2, 2, 2], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]);
    const r = slide(b, 4, 'left');
    expect(r.board.slice(0, 4)).toEqual([4, 4, 0, 0]);
    expect(r.gained).toBe(8);
  });

  it('a merged tile does not fuse again with a matching tile', () => {
    const b = board([2, 2, 4, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]);
    const r = slide(b, 4, 'left');
    expect(r.board.slice(0, 4)).toEqual([4, 4, 0, 0]);
    expect(r.gained).toBe(4);
  });

  it('slides towards every edge', () => {
    // A single 2 at row 1, column 1 (index 5).
    const b = board([0, 0, 0, 0], [0, 2, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]);
    expect(slide(b, 4, 'left').board[4]).toBe(2);
    expect(slide(b, 4, 'right').board[7]).toBe(2);
    expect(slide(b, 4, 'up').board[1]).toBe(2);
    expect(slide(b, 4, 'down').board[13]).toBe(2);
  });

  it('reports no movement for a blocked board', () => {
    const b = board([2, 4, 2, 4], [4, 2, 4, 2], [2, 4, 2, 4], [4, 2, 4, 2]);
    for (const d of ['left', 'right', 'up', 'down'] as const) {
      const r = slide(b, 4, d);
      expect(r.moved).toBe(false);
      expect(r.gained).toBe(0);
    }
    expect(canMove(b, 4)).toBe(false);
  });

  it('spawns only into empty cells, mostly 2s', () => {
    const rng = createRng(7);
    const b = new Array(16).fill(0);
    b[3] = 8;
    const idx = spawn(b, rng)!;
    expect(emptyCells(b)).not.toContain(idx);
    const counts = { 2: 0, 4: 0 };
    for (let i = 0; i < 400; i++) {
      const c = board(new Array(15).fill(0).concat([0]));
      spawn(c, rng);
      counts[c.find((v) => v)! === 4 ? 4 : 2]++;
    }
    expect(counts[4]).toBeLessThan(counts[2] / 3);
  });
});

describe('2048 game', () => {
  it('starts with two tiles and counts moves', () => {
    const rng = createRng(1);
    const s = createMergeState(4, rng);
    expect(s.board.filter(Boolean)).toHaveLength(2);
    const r = playMove(s, 'left', rng);
    expect(r).not.toBeNull();
    expect(s.moves).toBe(1);
    expect(s.board.filter(Boolean).length).toBeGreaterThanOrEqual(2);
  });

  it('scores merged tiles and tracks the top tile', () => {
    const rng = createRng(2);
    const s = createMergeState(4, rng);
    s.board = board([2, 2, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]);
    s.maxTile = 2;
    playMove(s, 'left', rng);
    expect(s.score).toBeGreaterThanOrEqual(4);
    expect(s.board[0]).toBe(4);
    expect(s.maxTile).toBe(4);
  });

  it('flags the win once, at the 2048 tile, and keeps playing', () => {
    const rng = createRng(3);
    const s = createMergeState(4, rng);
    s.board = board([1024, 1024, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]);
    const r = playMove(s, 'left', rng)!;
    expect(r.reachedWin).toBe(true);
    expect(s.won).toBe(true);
    expect(s.board[0]).toBe(WIN_TILE);
    // Keep sliding after the win.
    s.board = board([0, 2, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]);
    expect(playMove(s, 'left', rng)).not.toBeNull();
  });

  it('ends when the board is locked', () => {
    const rng = createRng(4);
    const s = createMergeState(4, rng);
    s.board = board([2, 4, 2, 4], [4, 2, 4, 2], [2, 4, 2, 4], [4, 2, 4, 2]);
    expect(playMove(s, 'left', rng)).toBeNull();
    // Force a state where a move exists but leaves a locked board.
    s.board = board([2, 2, 4, 8], [4, 2, 4, 2], [2, 4, 2, 4], [4, 2, 4, 2]);
    const r = playMove(s, 'left', rng);
    expect(r).not.toBeNull();
    // After the merge the board still has no moves only if it stayed locked;
    // verify the flag agrees with canMove either way.
    expect(s.over).toBe(!canMove(s.board, 4));
  });

  it('undoes one move at a time, restoring score and board', () => {
    const rng = createRng(5);
    const s = createMergeState(4, rng);
    const before = s.board.slice();
    const scoreBefore = s.score;
    playMove(s, 'left', rng);
    expect(s.moves).toBe(1);
    expect(undo(s)).toBe(true);
    expect(s.board).toEqual(before);
    expect(s.score).toBe(scoreBefore);
    expect(s.moves).toBe(0);
    expect(undo(s)).toBe(false);
  });

  it('does not undo after game over', () => {
    const rng = createRng(6);
    const s = createMergeState(4, rng);
    s.board = board([2, 4, 2, 4], [4, 2, 4, 2], [2, 4, 2, 4], [4, 2, 4, 2]);
    s.over = true;
    expect(undo(s)).toBe(false);
  });

  it('reports the largest tile', () => {
    expect(maxTile(board([0, 8, 0], [32, 0, 4], [0, 0, 0]))).toBe(32);
  });
});
